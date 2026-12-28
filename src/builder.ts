import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import type {
  SlideConfig,
  SlideLayout,
  StoreShotsConfig,
  StoreTargetId,
  StoreTargetSpec,
  ThemeId
} from "./types.js";
import { getStoreTarget } from "./presets.js";
import { getLocaleTypography, resolveLocalizedText } from "./locale.js";
import { getTheme } from "./themes.js";
import { getDeviceFrameCss, renderDeviceFrameHtml } from "./frames.js";

export interface BuiltSlideEntry {
  slideId: string;
  locale: string;
  target: StoreTargetId;
  theme: ThemeId;
  layout: SlideLayout;
  htmlPath: string;
  missingLocaleKeys: string[];
}

export interface BuildProjectResult {
  outputDir: string;
  tokensCssPath: string;
  indexHtmlPath: string;
  slides: BuiltSlideEntry[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatHeadlineWithAccent(text: string, accentWord: string): string {
  const escaped = escapeHtml(text);
  if (!accentWord) return escaped;
  const escapedAccent = escapeHtml(accentWord);
  const idx = escaped.indexOf(escapedAccent);
  if (idx === -1) return escaped;
  return (
    escaped.slice(0, idx) +
    `<span class="headline-accent">${escapedAccent}</span>` +
    escaped.slice(idx + escapedAccent.length)
  );
}

function computeFrameGeometry(target: StoreTargetSpec, layout: SlideLayout) {
  if (target.id === "ipad-pro-13") {
    return {
      frameWidth: Math.round(target.width * 0.78),
      frameHeight: Math.round(target.width * 0.78 * (2816 / 2155)),
      headlinePx: 126,
      subheadlinePx: 44,
      eyebrowPx: 28
    };
  }
  if (target.id === "google-play-phone") {
    const isBleed = layout === "hero-bleed" || layout === "editorial-flip";
    const w = Math.round(target.width * (isBleed ? 0.82 : 0.76));
    return {
      frameWidth: w,
      frameHeight: Math.round(w * (1528 / 720)),
      headlinePx: 84,
      subheadlinePx: 32,
      eyebrowPx: 22
    };
  }
  // App Store iPhone 6.9" / 6.5" — oversized Apple-store scale (88–94% width!)
  if (layout === "hero-bleed" || layout === "editorial-flip") {
    const w = Math.round(target.width * 0.86);
    return {
      frameWidth: w,
      frameHeight: Math.round(w * (1630 / 776)),
      headlinePx: 128,
      subheadlinePx: 42,
      eyebrowPx: 26
    };
  }
  if (layout === "popout-callout") {
    const w = Math.round(target.width * 0.84);
    return {
      frameWidth: w,
      frameHeight: Math.round(w * (1630 / 776)),
      headlinePx: 120,
      subheadlinePx: 40,
      eyebrowPx: 26
    };
  }
  if (layout === "angled-macro" || layout === "panoramic-bridge") {
    const w = Math.round(target.width * 0.82);
    return {
      frameWidth: w,
      frameHeight: Math.round(w * (1630 / 776)),
      headlinePx: 118,
      subheadlinePx: 40,
      eyebrowPx: 26
    };
  }
  const w = Math.round(target.width * 0.86);
  return {
    frameWidth: w,
    frameHeight: Math.round(w * (1630 / 776)),
    headlinePx: 118,
    subheadlinePx: 40,
    eyebrowPx: 26
  };
}

function renderLaurelSvg(): string {
  return `<svg class="laurel-svg" viewBox="0 0 28 54" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 4C12 12 8 24 10 38C11 44 15 49 21 51" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="14" cy="12" rx="6" ry="3.2" transform="rotate(-35 14 12)" fill="currentColor"/><ellipse cx="10" cy="21" rx="6.2" ry="3.2" transform="rotate(-18 10 21)" fill="currentColor"/><ellipse cx="9.5" cy="31" rx="6.2" ry="3.2" transform="rotate(6 9.5 31)" fill="currentColor"/><ellipse cx="12.5" cy="40.5" rx="6" ry="3.2" transform="rotate(28 12.5 40.5)" fill="currentColor"/></svg>`;
}

export function renderSlideHtml(params: {
  config: StoreShotsConfig;
  slide: SlideConfig;
  slideIndex: number;
  locale: string;
  targetId: StoreTargetId;
  screenRelPath: string;
  tokensRelPath: string;
  overrideTheme?: ThemeId;
}): { html: string; missingLocaleKeys: string[] } {
  const { config, slide, slideIndex, locale, targetId, screenRelPath, tokensRelPath } = params;
  const target = getStoreTarget(targetId);
  const typo = getLocaleTypography(locale);
  const themeId = params.overrideTheme ?? slide.theme ?? config.theme;
  const theme = getTheme(themeId);
  const fallback = config.defaultLocale ?? "en";

  const missingLocaleKeys: string[] = [];
  const eyebrowRes = resolveLocalizedText(slide.eyebrow, locale, fallback);
  if (slide.eyebrow && eyebrowRes.missing) missingLocaleKeys.push("eyebrow");

  const headlineRes = resolveLocalizedText(slide.headline, locale, fallback);
  if (headlineRes.missing) missingLocaleKeys.push("headline");

  const accentRes = resolveLocalizedText(slide.accentWord, locale, fallback);

  const subRes = resolveLocalizedText(slide.subheadline, locale, fallback);
  if (slide.subheadline && subRes.missing) missingLocaleKeys.push("subheadline");

  const badgeRes = resolveLocalizedText(slide.badge, locale, fallback);
  if (slide.badge && badgeRes.missing) missingLocaleKeys.push("badge");

  const layout: SlideLayout = slide.layout ?? "hero-bleed";
  const geom = computeFrameGeometry(target, layout);
  const isEditorialSerif = Boolean(theme.displayFontOverride?.includes("Instrument Serif"));
  const serifBoost = isEditorialSerif && locale === "en" ? 1.12 : 1.0;
  const headlinePx = Math.round(geom.headlinePx * typo.headlineScale * serifBoost);
  const subheadlinePx = Math.round(geom.subheadlinePx * typo.subheadlineScale);
  const displayFont = theme.displayFontOverride ?? typo.fontDisplay;

  // Social proof (Apple laurel or 4.9 star rating)
  let socialProofHtml = "";
  if (slide.socialProof) {
    const p1 = resolveLocalizedText(slide.socialProof.primary, locale, fallback);
    const p2 = resolveLocalizedText(slide.socialProof.secondary, locale, fallback);
    if (slide.socialProof.kind === "laurel") {
      socialProofHtml = `
      <div class="social-proof proof-laurel" data-qa-text="proof" data-qa-bg="${theme.bgBase}">
        ${renderLaurelSvg()}
        <div class="proof-body">
          <div class="proof-primary">${escapeHtml(p1.text)}</div>
          ${p2.text ? `<div class="proof-secondary">${escapeHtml(p2.text)}</div>` : ""}
        </div>
        <span class="laurel-flip">${renderLaurelSvg()}</span>
      </div>`;
    } else {
      socialProofHtml = `
      <div class="social-proof proof-rating" data-qa-text="proof" data-qa-bg="${theme.bgBase}">
        <div class="proof-stars">★★★★★</div>
        <div class="proof-primary">${escapeHtml(p1.text)}</div>
        ${p2.text ? `<div class="proof-secondary">${escapeHtml(p2.text)}</div>` : ""}
      </div>`;
    }
  }

  // Oversized popped-out UI cards (Copilot / Opal signature technique)
  const popoutCardsHtml = (slide.popoutCards ?? [])
    .slice(0, 2)
    .map((card, idx) => {
      const tRes = resolveLocalizedText(card.title, locale, fallback);
      if (tRes.missing) missingLocaleKeys.push(`popoutCards[${idx}].title`);
      const sRes = resolveLocalizedText(card.subtitle, locale, fallback);
      if (card.subtitle && sRes.missing) missingLocaleKeys.push(`popoutCards[${idx}].subtitle`);
      const posClass = idx === 0 ? "popout-card-top" : "popout-card-bottom";
      return `
        <div class="popout-card ${posClass}" data-qa-text="popout" data-qa-bg="${theme.cardBg}">
          <div class="popout-card-row">
            ${card.icon ? `<div class="popout-icon">${escapeHtml(card.icon)}</div>` : ""}
            <div class="popout-copy">
              <div class="popout-title">${escapeHtml(tRes.text)}</div>
              ${sRes.text ? `<div class="popout-sub">${escapeHtml(sRes.text)}</div>` : ""}
            </div>
            ${card.badge ? `<div class="popout-badge">${escapeHtml(card.badge)}</div>` : ""}
          </div>
        </div>`;
    })
    .join("\n");

  const metricsHtml = (slide.metrics ?? [])
    .slice(0, 2)
    .map((pill, idx) => {
      const labelRes = resolveLocalizedText(pill.label, locale, fallback);
      if (labelRes.missing) missingLocaleKeys.push(`metrics[${idx}].label`);
      const posClass = idx === 0 ? "metric-pill-left" : "metric-pill-right";
      return `
        <div class="metric-pill ${posClass} tone-${pill.tone ?? "neutral"}" data-qa-text="metric" data-qa-bg="${theme.cardBg}">
          <span class="metric-value">${escapeHtml(pill.value)}</span>
          <span class="metric-label">${escapeHtml(labelRes.text)}</span>
        </div>`;
    })
    .join("\n");

  const deviceHtml = renderDeviceFrameHtml({
    device: target.device,
    finish: theme.frameFinish,
    screenSrc: screenRelPath,
    screenAlt: `${config.appName} — ${headlineRes.text}`,
    widthPx: geom.frameWidth,
    heightPx: geom.frameHeight
  });

  // Companion back-layer card for panoramic-bridge (inspired by Craft Slide 2 & Flighty)
  const companionLayerHtml =
    layout === "panoramic-bridge"
      ? `<div class="panoramic-back-frame" aria-hidden="true">
          <div class="panoramic-back-bar"><span></span><span></span><span></span></div>
          <img src="${screenRelPath}" alt="" />
        </div>`
      : "";

  const copyBlockHtml = `
    <header class="copy-block" data-qa-copy-block="true">
      ${eyebrowRes.text ? `<div class="eyebrow" data-qa-text="eyebrow" data-qa-bg="${theme.bgBase}"><span>${escapeHtml(eyebrowRes.text)}</span></div>` : ""}
      <h1 class="headline" data-qa-text="headline" data-qa-bg="${theme.bgBase}">${formatHeadlineWithAccent(headlineRes.text, accentRes.text)}</h1>
      ${subRes.text ? `<p class="subheadline" data-qa-text="subheadline" data-qa-bg="${theme.bgBase}">${escapeHtml(subRes.text)}</p>` : ""}
      ${layout !== "editorial-flip" ? socialProofHtml : ""}
    </header>`;

  const stageBlockHtml = `
    <section class="stage" data-qa-stage="true">
      ${companionLayerHtml}
      ${deviceHtml}
      ${popoutCardsHtml}
      ${metricsHtml}
    </section>`;

  const isFlip = layout === "editorial-flip";

  const html = `<!doctype html>
<html lang="${escapeHtml(locale)}" dir="${typo.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${target.width}, initial-scale=1" />
  <title>${escapeHtml(config.appName)} — ${escapeHtml(slide.id)} (${escapeHtml(locale)} / ${escapeHtml(target.id)})</title>
  <link rel="stylesheet" href="${tokensRelPath}" />
  <style>
    :root {
      --canvas-w: ${target.width}px;
      --canvas-h: ${target.height}px;
      --safe-top: ${target.safeArea.top}px;
      --safe-bottom: ${target.safeArea.bottom}px;
      --safe-left: ${target.safeArea.left}px;
      --safe-right: ${target.safeArea.right}px;
      --bg-base: ${theme.bgBase};
      --bg-css: ${theme.bgCss};
      --text-primary: ${theme.textPrimary};
      --text-secondary: ${theme.textSecondary};
      --eyebrow-color: ${theme.eyebrowColor};
      --eyebrow-bg: ${theme.eyebrowBg};
      --eyebrow-border: ${theme.eyebrowBorder};
      --accent: ${config.accentColor ?? theme.accent};
      --accent-soft: ${theme.accentSoft};
      --card-bg: ${theme.cardBg};
      --card-border: ${theme.cardBorder};
      --card-text: ${theme.cardText};
      --card-muted: ${theme.cardMuted};
      --font-sans: ${typo.fontSans};
      --font-display: ${displayFont};
      --font-mono: ${typo.fontMono};
      --headline-size: ${headlinePx}px;
      --headline-lh: ${typo.headlineLineHeight};
      --headline-ls: ${typo.headlineLetterSpacing};
      --headline-weight: ${theme.displayWeight};
      --subheadline-size: ${subheadlinePx}px;
      --subheadline-lh: ${typo.subheadlineLineHeight};
      --eyebrow-size: ${geom.eyebrowPx}px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
      width: var(--canvas-w);
      height: var(--canvas-h);
      overflow: hidden;
      background: var(--bg-base);
      font-family: var(--font-sans);
      color: var(--text-primary);
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    .canvas {
      position: relative;
      width: var(--canvas-w);
      height: var(--canvas-h);
      background: var(--bg-css);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: var(--safe-top) var(--safe-right) 0 var(--safe-left);
    }

    .canvas.layout-editorial-flip {
      padding: 0 var(--safe-right) var(--safe-bottom) var(--safe-left);
      justify-content: space-between;
    }

    /* Ambient theme light sculpture */
    .decor-sunlit-halo {
      position: absolute;
      width: 1500px;
      height: 1100px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.72) 0%, rgba(255, 250, 240, 0) 68%);
      top: -280px;
      left: 50%;
      transform: translateX(-50%);
      pointer-events: none;
    }
    .decor-ice-bloom {
      position: absolute;
      width: 1400px;
      height: 1200px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(96, 165, 250, 0.28) 0%, rgba(191, 219, 254, 0) 68%);
      top: 32%;
      left: 50%;
      transform: translateX(-50%);
      pointer-events: none;
    }
    .decor-cobalt-arc {
      position: absolute;
      width: 1680px;
      height: 1680px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 62%);
      top: -640px;
      right: -460px;
      pointer-events: none;
    }
    .decor-aurora-rim {
      position: absolute;
      top: 34%;
      left: 50%;
      transform: translateX(-50%);
      width: 1160px;
      height: 980px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(167, 139, 250, 0.44) 0%, rgba(56, 189, 248, 0.18) 40%, transparent 70%);
      filter: blur(56px);
      pointer-events: none;
    }

    .copy-block {
      position: relative;
      z-index: 8;
      width: 100%;
      max-width: calc(var(--canvas-w) - var(--safe-left) - var(--safe-right));
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 24px;
      margin-bottom: 54px;
      flex-shrink: 0;
    }

    .layout-editorial-flip .copy-block {
      margin-bottom: 0;
      margin-top: 44px;
    }

    .layout-angled-macro .copy-block,
    .layout-offset-left .copy-block {
      align-items: flex-start;
      text-align: start;
    }

    .eyebrow {
      font-family: var(--font-sans);
      font-size: var(--eyebrow-size);
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--eyebrow-color);
      line-height: 1.2;
      opacity: 0.92;
    }

    .headline {
      font-family: var(--font-display);
      font-size: var(--headline-size);
      font-weight: var(--headline-weight);
      line-height: var(--headline-lh);
      letter-spacing: var(--headline-ls);
      color: var(--text-primary);
      max-width: 100%;
      word-break: ${typo.wordBreak};
      overflow-wrap: break-word;
      text-wrap: balance;
    }

    .headline-accent {
      color: var(--accent);
      font-style: ${theme.headlineItalicAccent ? "italic" : "normal"};
    }

    .subheadline {
      font-family: var(--font-sans);
      font-size: var(--subheadline-size);
      font-weight: 500;
      line-height: var(--subheadline-lh);
      color: var(--text-secondary);
      max-width: 90%;
      word-break: ${typo.wordBreak};
      overflow-wrap: break-word;
      text-wrap: pretty;
    }

    /* Apple Award Laurel / Star Rating Proof */
    .social-proof {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      margin-top: 8px;
      color: var(--text-secondary);
    }
    .proof-laurel .laurel-svg {
      width: 28px;
      height: 52px;
      opacity: 0.72;
    }
    .laurel-flip {
      display: inline-flex;
      transform: scaleX(-1);
    }
    .proof-body {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .proof-primary {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text-primary);
      line-height: 1.15;
    }
    .proof-secondary {
      font-size: 22px;
      font-weight: 500;
      color: var(--text-secondary);
      line-height: 1.2;
    }
    .proof-rating {
      flex-direction: column;
      gap: 4px;
    }
    .proof-stars {
      font-size: 34px;
      letter-spacing: 0.08em;
      color: var(--accent);
      line-height: 1;
    }

    /* Stage & Layout Archetypes */
    .stage {
      position: relative;
      z-index: 4;
      width: 100%;
      flex: 1;
      display: flex;
      justify-content: center;
      align-items: flex-start;
    }

    /* 1. hero-bleed: Huge edge-bleeding phone cropped cleanly at bottom */
    .layout-hero-bleed .stage {
      padding-top: 12px;
    }
    .layout-hero-bleed .device-frame {
      transform: translateY(10px);
    }

    /* 2. editorial-flip: Phone emerges cleanly from TOP edge, copy anchored at BOTTOM */
    .layout-editorial-flip .stage {
      align-items: flex-end;
      max-height: 70%;
      overflow: visible;
    }
    .layout-editorial-flip .device-frame {
      transform: translateY(11%);
    }

    /* 3. popout-callout: Oversized UI widget cards floating cleanly above phone bezel (Copilot style) */
    .layout-popout-callout .device-frame {
      transform: translateY(196px);
    }
    .popout-card {
      position: absolute;
      z-index: 18;
      width: 96%;
      max-width: 1080px;
      background: var(--card-bg);
      border: 2px solid var(--card-border);
      border-radius: 40px;
      padding: 34px 40px;
      box-shadow:
        0 40px 88px -18px rgba(10, 19, 36, 0.28),
        0 14px 32px -8px rgba(10, 19, 36, 0.14);
      backdrop-filter: blur(22px);
    }
    .popout-card-top {
      top: 0px;
      left: 50%;
      transform: translateX(-50%);
    }
    .popout-card-bottom {
      bottom: 132px;
      left: 50%;
      transform: translateX(-50%);
    }
    .popout-card-row {
      display: flex;
      align-items: center;
      gap: 26px;
    }
    .popout-icon {
      width: 82px;
      height: 82px;
      border-radius: 24px;
      background: var(--accent-soft);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 38px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .popout-copy {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
      min-width: 0;
    }
    .popout-title {
      font-size: 36px;
      font-weight: 750;
      line-height: 1.18;
      color: var(--card-text);
      letter-spacing: -0.02em;
    }
    .popout-sub {
      font-size: 27px;
      font-weight: 500;
      line-height: 1.32;
      color: var(--card-muted);
    }
    .popout-badge {
      padding: 12px 24px;
      border-radius: 999px;
      background: var(--accent);
      color: #FFFFFF;
      font-family: var(--font-mono);
      font-size: 24px;
      font-weight: 700;
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* 4. angled-macro: Dynamic 7deg tilt + foreground macro highlight card */
    .layout-angled-macro .device-frame {
      transform: translate(110px, 30px) rotate(-6.5deg);
    }
    .layout-angled-macro .popout-card-top {
      width: 78%;
      left: 0;
      transform: none;
      top: auto;
      bottom: 180px;
    }

    /* 5. panoramic-bridge: Multi-device layered depth (inspired by Craft & Flighty) */
    .layout-panoramic-bridge .device-frame {
      transform: translate(-56px, 140px);
      z-index: 6;
    }
    .panoramic-back-frame {
      position: absolute;
      right: -140px;
      top: 0px;
      width: 78%;
      height: auto;
      aspect-ratio: 2155 / 2816;
      border-radius: 56px;
      padding: 20px;
      background: linear-gradient(145deg, #272B36 0%, #10131A 100%);
      border: 3px solid rgba(255, 255, 255, 0.22);
      box-shadow: 0 40px 90px rgba(2, 6, 23, 0.34);
      z-index: 2;
      overflow: hidden;
      opacity: 0.94;
    }
    .panoramic-back-bar {
      display: flex;
      gap: 10px;
      padding: 8px 14px 16px;
    }
    .panoramic-back-bar span {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.24);
    }
    .panoramic-back-frame img {
      width: 100%;
      height: calc(100% - 38px);
      object-fit: cover;
      object-position: top center;
      border-radius: 36px;
      display: block;
    }

    /* Legacy layout compatibility */
    .layout-offset-right .device-frame { transform: translateX(76px) rotate(-2.5deg); }
    .layout-offset-left .device-frame { transform: translateX(-76px) rotate(2.5deg); }

    .metric-pill {
      position: absolute;
      z-index: 16;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 26px 34px;
      border-radius: 32px;
      background: var(--card-bg);
      border: 2px solid var(--card-border);
      box-shadow: 0 32px 68px -12px rgba(2, 6, 23, 0.28);
      backdrop-filter: blur(18px);
      min-width: 260px;
    }
    .metric-pill-left { left: 16px; bottom: 132px; }
    .metric-pill-right { right: 16px; bottom: 260px; }
    .metric-value {
      font-family: var(--font-display);
      font-size: 54px;
      font-weight: 800;
      line-height: 1.02;
      color: var(--card-text);
      letter-spacing: -0.03em;
    }
    .metric-label {
      font-family: var(--font-sans);
      font-size: 25px;
      font-weight: 600;
      line-height: 1.25;
      color: var(--card-muted);
    }

    .slide-badge {
      position: absolute;
      bottom: 52px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 18;
      padding: 16px 36px;
      border-radius: 999px;
      background: var(--card-bg);
      border: 2px solid var(--card-border);
      color: var(--card-text);
      font-family: var(--font-sans);
      font-size: 27px;
      font-weight: 700;
      box-shadow: 0 20px 44px rgba(2, 6, 23, 0.24);
      white-space: nowrap;
    }

    /* Compact Google Play 1080x1920 scaling */
    .target-google-play-phone .copy-block {
      gap: 14px;
      margin-bottom: 28px;
    }
    .target-google-play-phone .popout-card {
      padding: 20px 24px;
      border-radius: 26px;
    }
    .target-google-play-phone .popout-icon { width: 54px; height: 54px; border-radius: 16px; font-size: 24px; }
    .target-google-play-phone .popout-title { font-size: 24px; }
    .target-google-play-phone .popout-sub { font-size: 18px; }
    .target-google-play-phone .popout-badge { font-size: 16px; padding: 8px 16px; }
    .target-google-play-phone .proof-primary { font-size: 22px; }
    .target-google-play-phone .proof-secondary { font-size: 16px; }
    .target-google-play-phone .proof-stars { font-size: 24px; }
    .target-google-play-phone .metric-pill { padding: 16px 22px; border-radius: 22px; min-width: 190px; }
    .target-google-play-phone .metric-value { font-size: 36px; }
    .target-google-play-phone .metric-label { font-size: 18px; }
    .target-google-play-phone.layout-editorial-flip .device-frame { transform: translateY(-2%); }
    .target-google-play-phone .device-pixel { border-radius: 68px; padding: 16px; }
    .target-google-play-phone .device-pixel .device-bezel-inner { border-radius: 54px; }

    ${getDeviceFrameCss()}
  </style>
</head>
<body>
  <main
    class="canvas theme-${themeId} layout-${layout} target-${target.id}"
    data-qa-canvas="true"
    data-qa-bg="${theme.bgBase}"
    data-qa-target="${target.id}"
    data-qa-locale="${escapeHtml(locale)}"
    data-qa-slide="${escapeHtml(slide.id)}"
    data-qa-slide-index="${slideIndex}"
    data-qa-safe-top="${target.safeArea.top}"
    data-qa-safe-bottom="${target.safeArea.bottom}"
    data-qa-safe-left="${target.safeArea.left}"
    data-qa-safe-right="${target.safeArea.right}"
    data-qa-missing-locales="${escapeHtml(missingLocaleKeys.join(","))}"
  >
    ${theme.extraDecorHtml}
    ${isFlip ? stageBlockHtml + copyBlockHtml : copyBlockHtml + stageBlockHtml}
    ${badgeRes.text ? `<div class="slide-badge" data-qa-text="badge" data-qa-bg="${theme.cardBg}">${escapeHtml(badgeRes.text)}</div>` : ""}
  </main>
</body>
</html>`;

  return { html, missingLocaleKeys };
}

export async function buildProject(params: {
  config: StoreShotsConfig;
  projectDir: string;
  outputDir?: string;
  locales?: string[];
  targets?: StoreTargetId[];
  overrideTheme?: ThemeId;
}): Promise<BuildProjectResult> {
  const { config, projectDir } = params;
  const outputDir = path.resolve(projectDir, params.outputDir ?? config.outputDir ?? ".store-shots");
  await mkdir(outputDir, { recursive: true });

  const tokensCssPath = path.join(outputDir, "tokens.css");
  const tokensCss = `/* store-shots editable design tokens
 * Edit these CSS custom properties to customize your generated screenshot project.
 * Re-run 'store-shots export' or 'store-shots qa' to verify and render PNGs.
 */
:root {
  --studio-radius-pill: 999px;
  --studio-shadow-strength: 1;
}
`;
  await writeFile(tokensCssPath, tokensCss, "utf8");

  const locales = params.locales ?? config.locales;
  const targets = params.targets ?? config.targets;
  const builtSlides: BuiltSlideEntry[] = [];

  for (const targetId of targets) {
    for (const locale of locales) {
      const slideDir = path.join(outputDir, "slides", targetId, locale);
      await mkdir(slideDir, { recursive: true });

      for (let i = 0; i < config.slides.length; i++) {
        const slide = config.slides[i]!;
        const htmlPath = path.join(slideDir, `${slide.id}.html`);
        const absScreenPath = path.resolve(projectDir, slide.screen);
        const screenRelPath = path.relative(slideDir, absScreenPath).split(path.sep).join("/");
        try {
          await access(absScreenPath);
        } catch {
          // Keep relative path so QA can flag missing image explicitly
        }
        const tokensRelPath = path.relative(slideDir, tokensCssPath).split(path.sep).join("/");

        const { html, missingLocaleKeys } = renderSlideHtml({
          config,
          slide,
          slideIndex: i,
          locale,
          targetId,
          screenRelPath,
          tokensRelPath,
          overrideTheme: params.overrideTheme
        });

        await writeFile(htmlPath, html, "utf8");
        builtSlides.push({
          slideId: slide.id,
          locale,
          target: targetId,
          theme: params.overrideTheme ?? slide.theme ?? config.theme,
          layout: slide.layout ?? "hero-bleed",
          htmlPath,
          missingLocaleKeys
        });
      }
    }
  }

  // Generate local editable Studio Workbench index.html
  const indexHtmlPath = path.join(outputDir, "index.html");
  const cardsHtml = builtSlides
    .map((entry) => {
      const rel = path.relative(outputDir, entry.htmlPath).split(path.sep).join("/");
      const spec = getStoreTarget(entry.target);
      const scale = 280 / spec.width;
      const previewH = Math.round(spec.height * scale);
      return `
      <article class="card">
        <div class="card-meta">
          <span class="pill">${escapeHtml(entry.layout)}</span>
          <span class="pill pill-locale">${escapeHtml(entry.locale)}</span>
          <strong>${escapeHtml(entry.slideId)}</strong>
          <a href="${rel}" target="_blank">Open HTML →</a>
        </div>
        <div class="frame-box" style="width:280px;height:${previewH}px;">
          <iframe src="${rel}" width="${spec.width}" height="${spec.height}" style="transform:scale(${scale.toFixed(4)});transform-origin:0 0;border:0;pointer-events:none;"></iframe>
        </div>
      </article>`;
    })
    .join("\n");

  const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(config.appName)} — store-shots Studio Workbench</title>
  <style>
    body { margin: 0; font-family: Inter, system-ui, sans-serif; background: #0B0E14; color: #F8FAFC; padding: 32px; }
    header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 28px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 16px; }
    h1 { font-size: 22px; margin: 0; }
    .sub { color: #94A3B8; font-size: 13px; }
    .grid { display: flex; flex-wrap: wrap; gap: 24px; }
    .card { background: #131824; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .card-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .card-meta a { margin-left: auto; color: #818CF8; text-decoration: none; }
    .pill { background: rgba(129,140,248,0.16); color: #C7D2FE; padding: 2px 8px; border-radius: 999px; font-size: 11px; }
    .pill-locale { background: rgba(16,185,129,0.16); color: #A7F3D0; }
    .frame-box { overflow: hidden; border-radius: 10px; background: #05070B; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(config.appName)} — Editable HTML Studio</h1>
      <div class="sub">Generated by store-shots · ${builtSlides.length} slides across ${targets.length} target(s) × ${locales.length} locale(s)</div>
    </div>
    <div class="sub">100% Local · MIT</div>
  </header>
  <main class="grid">
    ${cardsHtml}
  </main>
</body>
</html>`;

  await writeFile(indexHtmlPath, indexHtml, "utf8");

  return {
    outputDir,
    tokensCssPath,
    indexHtmlPath,
    slides: builtSlides
  };
}
