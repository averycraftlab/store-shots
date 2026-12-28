import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StoreShotsConfig, StoryboardBeat, StoryboardOutput } from "./types.js";
import { getLocaleTypography, resolveLocalizedText } from "./locale.js";
import { getTheme } from "./themes.js";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DEFAULT_TRANSITIONS = ["zoom-in", "slide-left", "morph", "slide-left", "crossfade"] as const;
const DEFAULT_CUES = [
  "Hero reveal: subtle phone rise + waveform pulse",
  "Slide pan into live transcript highlight & AI bullets",
  "Morph ring timer into active deep-focus session",
  "Animated bar chart sweep + streak counter tick",
  "Multi-language ribbon glide + App Store CTA lockup"
];

export async function generateStoryboard(params: {
  config: StoreShotsConfig;
  projectDir: string;
  locale?: string;
  outputDir?: string;
  aspectRatio?: "9:16" | "16:9";
}): Promise<StoryboardOutput> {
  const { config, projectDir } = params;
  const locale = params.locale ?? config.defaultLocale ?? config.locales[0] ?? "en";
  const outputDir = path.resolve(
    projectDir,
    params.outputDir ?? config.outputDir ?? ".store-shots",
    "storyboard"
  );
  await mkdir(outputDir, { recursive: true });

  const typo = getLocaleTypography(locale);
  const theme = getTheme(config.theme);
  const aspectRatio = params.aspectRatio ?? "9:16";
  const fallback = config.defaultLocale ?? "en";

  let cursor = 0;
  const beats: StoryboardBeat[] = config.slides.map((slide, idx) => {
    const sb = slide.storyboard;
    const durationSec = sb?.durationSec ?? (idx === 0 ? 4.5 : idx === config.slides.length - 1 ? 5.0 : 4.0);
    const startSec = Number(cursor.toFixed(1));
    cursor += durationSec;
    const endSec = Number(cursor.toFixed(1));

    const headline = resolveLocalizedText(slide.headline, locale, fallback).text;
    const sub = resolveLocalizedText(slide.subheadline, locale, fallback).text;
    const voiceover = sb?.voiceover
      ? resolveLocalizedText(sb.voiceover, locale, fallback).text
      : sub || headline;

    const absScreen = path.resolve(projectDir, slide.screen);
    const relScreen = path.relative(outputDir, absScreen).split(path.sep).join("/");

    return {
      index: idx + 1,
      slideId: slide.id,
      startSec,
      endSec,
      durationSec,
      transition: sb?.transition ?? DEFAULT_TRANSITIONS[idx % DEFAULT_TRANSITIONS.length]!,
      motionCue: sb?.motionCue ?? DEFAULT_CUES[idx % DEFAULT_CUES.length]!,
      headline,
      voiceover,
      sfx: sb?.sfx ?? (idx === 0 ? "Soft chime + ambient swell" : idx === config.slides.length - 1 ? "Warm resolve chord" : "Subtle UI tap"),
      screenImage: relScreen
    };
  });

  const totalDurationSec = Number(cursor.toFixed(1));
  const jsonPath = path.join(outputDir, `storyboard-${locale}.json`);
  const htmlPath = path.join(outputDir, `storyboard-${locale}.html`);

  const payload = {
    appName: config.appName,
    locale,
    aspectRatio,
    totalDurationSec,
    storeGuidance: "Apple App Preview (15–30s, 30fps, H.264) & Google Play Promo Video",
    beats
  };

  await writeFile(jsonPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

  const timelineSegments = beats
    .map((beat) => {
      const pct = ((beat.durationSec / totalDurationSec) * 100).toFixed(2);
      return `
        <div class="tl-seg" style="width:${pct}%">
          <span class="tl-num">0${beat.index}</span>
          <span class="tl-time">${beat.startSec.toFixed(1)}s–${beat.endSec.toFixed(1)}s</span>
          <span class="tl-trans">${escapeHtml(beat.transition)}</span>
        </div>`;
    })
    .join("\n");

  const beatCards = beats
    .map(
      (beat) => `
      <article class="beat-card">
        <div class="beat-top">
          <span class="beat-index">BEAT 0${beat.index}</span>
          <span class="beat-dur">${beat.durationSec.toFixed(1)}s</span>
          <span class="beat-trans">${escapeHtml(beat.transition)}</span>
        </div>
        <div class="beat-frame">
          <div class="mini-phone">
            <div class="mini-island"></div>
            <img src="${beat.screenImage}" alt="${escapeHtml(beat.slideId)}" />
          </div>
          <div class="beat-tc">${beat.startSec.toFixed(1)}s → ${beat.endSec.toFixed(1)}s</div>
        </div>
        <h3 class="beat-headline">${escapeHtml(beat.headline)}</h3>
        <div class="beat-meta">
          <div class="meta-row">
            <span class="meta-k">MOTION</span>
            <span class="meta-v">${escapeHtml(beat.motionCue)}</span>
          </div>
          <div class="meta-row">
            <span class="meta-k">VOICEOVER</span>
            <span class="meta-v vo">“${escapeHtml(beat.voiceover)}”</span>
          </div>
          <div class="meta-row">
            <span class="meta-k">SFX</span>
            <span class="meta-v">${escapeHtml(beat.sfx)}</span>
          </div>
        </div>
      </article>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="${escapeHtml(locale)}" dir="${typo.dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(config.appName)} — App Preview Storyboard (${escapeHtml(locale)})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #080A10;
      color: #F8FAFC;
      font-family: ${typo.fontSans};
      padding: 44px 48px;
      width: 1920px;
      -webkit-font-smoothing: antialiased;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-bottom: 28px;
    }
    .kicker {
      font-family: ${typo.fontMono};
      font-size: 13px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #818CF8;
      margin-bottom: 8px;
    }
    h1 {
      font-size: 38px;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.1;
    }
    .stats {
      display: flex;
      gap: 12px;
    }
    .stat-pill {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 999px;
      padding: 10px 18px;
      font-family: ${typo.fontMono};
      font-size: 13px;
      color: #CBD5E1;
    }
    .stat-pill strong { color: #FFFFFF; }
    .timeline-bar {
      display: flex;
      gap: 6px;
      background: #101420;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      padding: 10px;
      margin-bottom: 28px;
    }
    .tl-seg {
      background: linear-gradient(90deg, rgba(99, 102, 241, 0.24), rgba(56, 189, 248, 0.18));
      border: 1px solid rgba(129, 140, 248, 0.35);
      border-radius: 9px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: ${typo.fontMono};
      font-size: 12px;
    }
    .tl-num { color: #A5B4FC; font-weight: 700; }
    .tl-time { color: #F8FAFC; }
    .tl-trans { color: #94A3B8; font-size: 11px; text-transform: uppercase; }
    .beats-grid {
      display: grid;
      grid-template-columns: repeat(${Math.min(beats.length, 5)}, minmax(0, 1fr));
      gap: 20px;
    }
    .beat-card {
      background: linear-gradient(180deg, #121725 0%, #0D111B 100%);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 22px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .beat-top {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: ${typo.fontMono};
      font-size: 11px;
    }
    .beat-index {
      color: #A5B4FC;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    .beat-dur {
      background: rgba(16, 185, 129, 0.16);
      color: #6EE7B7;
      padding: 3px 8px;
      border-radius: 999px;
      font-weight: 600;
    }
    .beat-trans {
      margin-left: auto;
      color: #94A3B8;
      text-transform: uppercase;
    }
    .beat-frame {
      position: relative;
      background: ${theme.bgCss};
      border-radius: 16px;
      padding: 18px 20px 36px;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: hidden;
      height: 390px;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .mini-phone {
      position: relative;
      width: 148px;
      height: auto;
      aspect-ratio: 776 / 1630;
      flex: none;
      border-radius: 28px;
      padding: 6px;
      background: linear-gradient(145deg, #3B3F49, #13151B);
      box-shadow: 0 22px 44px rgba(0, 0, 0, 0.45);
      overflow: hidden;
    }
    .mini-island {
      position: absolute;
      top: 11px;
      left: 50%;
      transform: translateX(-50%);
      width: 44px;
      height: 12px;
      border-radius: 999px;
      background: #050507;
      z-index: 4;
    }
    .mini-phone img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      border-radius: 22px;
      display: block;
    }
    .beat-tc {
      position: absolute;
      bottom: 10px;
      right: 12px;
      background: rgba(8, 10, 16, 0.82);
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 4px 10px;
      border-radius: 999px;
      font-family: ${typo.fontMono};
      font-size: 11px;
      color: #E2E8F0;
    }
    .beat-headline {
      font-size: 18px;
      font-weight: 650;
      line-height: 1.3;
      color: #F8FAFC;
      min-height: 46px;
    }
    .beat-meta {
      display: flex;
      flex-direction: column;
      gap: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 12px;
    }
    .meta-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .meta-k {
      font-family: ${typo.fontMono};
      font-size: 10px;
      letter-spacing: 0.10em;
      color: #64748B;
      font-weight: 700;
    }
    .meta-v {
      font-size: 13px;
      line-height: 1.4;
      color: #CBD5E1;
    }
    .meta-v.vo {
      color: #E0E7FF;
      font-style: italic;
    }
  </style>
</head>
<body>
  <header class="header">
    <div>
      <div class="kicker">APP PREVIEW &amp; PLAY PROMO STORYBOARD · STORE-SHOTS</div>
      <h1>${escapeHtml(config.appName)} — ${beats.length}-Beat Preview Video Script</h1>
    </div>
    <div class="stats">
      <div class="stat-pill">LOCALE <strong>${escapeHtml(locale)}</strong></div>
      <div class="stat-pill">ASPECT <strong>${aspectRatio}</strong></div>
      <div class="stat-pill">DURATION <strong>${totalDurationSec.toFixed(1)}s</strong></div>
      <div class="stat-pill">SPEC <strong>App Store 15–30s</strong></div>
    </div>
  </header>

  <section class="timeline-bar" aria-label="Video Timeline">
    ${timelineSegments}
  </section>

  <main class="beats-grid">
    ${beatCards}
  </main>
</body>
</html>`;

  await writeFile(htmlPath, html, "utf8");

  return {
    appName: config.appName,
    locale,
    totalDurationSec,
    aspectRatio,
    beats,
    htmlPath,
    jsonPath
  };
}
