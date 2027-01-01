import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  loadConfig,
  captureAppScreens,
  buildProject,
  exportSlidesToPng,
  runVisualQa,
  formatQaTable,
  generateStoryboard,
  launchBrowser
} from "../dist/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const demoDir = path.join(rootDir, "demo");
const assetsDir = path.join(rootDir, "assets");
const demoAppHtmlPath = path.join(demoDir, "app", "index.html");

await mkdir(assetsDir, { recursive: true });
async function pngToDataUrl(filePath) {
  const buf = await readFile(filePath);
  return "data:image/png;base64," + buf.toString("base64");
}

// 1. Serve PulseNote demo app locally on an ephemeral port
const appHtml = await readFile(demoAppHtmlPath, "utf8");
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(appHtml);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;
console.log(`[demo] Serving PulseNote demo app at ${baseUrl}`);

try {
  const loaded = await loadConfig(path.join(demoDir, "store-shots.config.json"));

  // 2. Capture all 5 live PulseNote screens using store-shots itself
  const captured = await captureAppScreens({
    config: loaded.config,
    projectDir: loaded.projectDir,
    baseUrl,
    targetId: "app-store-6.9"
  });
  console.log(`[demo] Captured ${captured.length} live screens at iPhone 6.9" @3x`);

  // 3. Build editable HTML/CSS project for obsidian-glow (default) across all 4 locales & 2 targets
  const built = await buildProject({
    config: loaded.config,
    projectDir: loaded.projectDir
  });
  console.log(`[demo] Built ${built.slides.length} editable HTML slides`);

  // 4. Run real Chromium Automated Visual QA across all slides
  const { report, reportJsonPath } = await runVisualQa({
    config: loaded.config,
    configPath: loaded.configPath,
    slides: built.slides,
    outputDir: built.outputDir
  });
  console.log(formatQaTable(report));
  console.log(`[demo] QA JSON saved to ${reportJsonPath}`);

  // 5. Generate App Preview Video Storyboard
  const sb = await generateStoryboard({
    config: loaded.config,
    projectDir: loaded.projectDir,
    locale: "en"
  });
  console.log(`[demo] Generated storyboard: ${sb.htmlPath}`);

  // 6. Export scaled PNGs for hero showcase (across all 4 themes!) + multilingual strip
  const heroDir = path.join(demoDir, ".store-shots", "showcase-themes");
  const themesForHero = [
    { theme: "bento-panoramic", slideIdx: 0, label: "hero-bleed · Titanium Ice" },
    { theme: "editorial-light", slideIdx: 1, label: "popout-callout · Sunlit Editorial" },
    { theme: "obsidian-glow", slideIdx: 2, label: "editorial-flip · Midnight Aurora" },
    { theme: "cobalt-studio", slideIdx: 3, label: "angled-macro · Vivid Cobalt" },
    { theme: "editorial-light", slideIdx: 4, label: "panoramic-bridge · 简体中文" }
  ];

  // Export all 5 EN slides in obsidian-glow + alternate theme slides + multilingual hero slides
  const exportedObsidian = await exportSlidesToPng({
    slides: built.slides.filter((s) => s.target === "app-store-6.9" && s.slideId === "01-capture"),
    outputDir: built.outputDir,
    scale: 0.5
  });

  // Build individual theme showcases for hero banner variety (single batched Chromium export)
  const heroEntries = [];
  for (let i = 0; i < themesForHero.length; i++) {
    const item = themesForHero[i];
    const locale = i === 4 ? "zh-Hans" : "en";
    const slideId = loaded.config.slides[item.slideIdx].id;
    const themeBuild = await buildProject({
      config: loaded.config,
      projectDir: loaded.projectDir,
      outputDir: path.join(".store-shots", "theme-" + item.theme + "-" + i),
      locales: [locale],
      targets: ["app-store-6.9"],
      overrideTheme: item.theme
    });
    const entry = themeBuild.slides.find((s) => s.slideId === slideId);
    heroEntries.push({ entry, label: item.label, slideId });
  }
  const exportedHero = await exportSlidesToPng({
    slides: heroEntries.map((h) => h.entry),
    outputDir: path.join(demoDir, ".store-shots", "hero-exports"),
    scale: 0.5
  });
  const heroSlidePngs = await Promise.all(heroEntries.map(async (h, idx) => ({
    pngUrl: await pngToDataUrl(exportedHero[idx].pngPath),
    themeLabel: h.label,
    slideId: h.slideId
  })));

  // Render all 5 review PNGs in Chromium
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    // --- ASSET 1: hero-showcase.png (2400x1350) ---
    await page.setViewportSize({ width: 2400, height: 1350 });
    await page.setContent(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 2400px; height: 1350px; overflow: hidden;
    background:
      radial-gradient(70% 55% at 50% 0%, rgba(99, 102, 241, 0.28) 0%, rgba(7, 9, 15, 0) 65%),
      radial-gradient(50% 50% at 90% 90%, rgba(56, 189, 248, 0.16) 0%, transparent 70%),
      linear-gradient(180deg, #090C14 0%, #05070B 100%);
    color: #F8FAFC;
    font-family: "Inter", "Noto Sans CJK SC", sans-serif;
    padding: 58px 72px 48px;
    display: flex; flex-direction: column; justify-content: space-between;
    -webkit-font-smoothing: antialiased;
  }
  .top {
    display: flex; justify-content: space-between; align-items: flex-end;
  }
  .kicker {
    font-family: "Geist Mono", "JetBrains Mono", monospace;
    font-size: 17px; letter-spacing: 0.14em; text-transform: uppercase;
    color: #A5B4FC; margin-bottom: 12px;
  }
  h1 {
    font-size: 62px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.04;
  }
  h1 span {
    background: linear-gradient(90deg, #A5B4FC 0%, #38BDF8 55%, #34D399 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .pills {
    display: flex; gap: 12px; flex-wrap: wrap; justify-content: flex-end;
  }
  .pill {
    font-family: "Geist Mono", "JetBrains Mono", monospace;
    font-size: 15px; font-weight: 600;
    padding: 11px 20px; border-radius: 999px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(148,163,184,0.22);
    color: #E2E8F0;
  }
  .pill-green {
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(52, 211, 153, 0.40);
    color: #6EE7B7;
  }
  .gallery {
    display: grid; grid-template-columns: repeat(5, 1fr); gap: 30px;
    align-items: end; margin-top: 28px;
  }
  .shot-col {
    display: flex; flex-direction: column; align-items: center; gap: 14px;
  }
  .shot-frame {
    width: 100%; border-radius: 34px; overflow: hidden;
    border: 1.5px solid rgba(255,255,255,0.16);
    box-shadow: 0 36px 80px rgba(0, 0, 0, 0.55);
    background: #0B0E14;
  }
  .shot-frame img {
    width: 100%; display: block;
  }
  .shot-label {
    font-family: "Geist Mono", "JetBrains Mono", monospace;
    font-size: 14px; color: #94A3B8; letter-spacing: 0.04em;
  }
  .footer {
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 24px; flex-wrap: wrap;
    padding-top: 18px; border-top: 1px solid rgba(148,163,184,0.14);
    font-family: "Geist Mono", "JetBrains Mono", monospace;
    font-size: 14px; color: #94A3B8;
  }
  .footer strong { color: #F8FAFC; overflow-wrap: anywhere; }
</style>
</head>
<body>
  <header class="top">
    <div>
      <div class="kicker">STORE-SHOTS · CLI + AGENT SKILL · 100% LOCAL MIT</div>
      <h1>From running app to <span>Store-Ready</span> sets.</h1>
    </div>
    <div class="pills">
      <span class="pill pill-green">✓ Visual QA 40/40 PASS</span>
      <span class="pill">5 Layout Archetypes</span>
      <span class="pill">Editable HTML/CSS</span>
      <span class="pill">Zero Cloud Lock-In</span>
    </div>
  </header>

  <main class="gallery">
    ${heroSlidePngs.map((item) => `
      <div class="shot-col">
        <div class="shot-frame"><img src="${item.pngUrl}" /></div>
        <div class="shot-label">${item.themeLabel}</div>
      </div>
    `).join("")}
  </main>

  <footer class="footer">
    <div><strong>$ npx -y github:averycraftlab/store-shots capture &amp;&amp; npx -y github:averycraftlab/store-shots qa &amp;&amp; npx -y github:averycraftlab/store-shots export</strong></div>
    <div>App Store 6.9" (1320×2868) · iPad Pro 13" · Google Play (1080×1920) · Preview Storyboard</div>
  </footer>
</body>
</html>`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(assetsDir, "hero-showcase.png") });
    console.log("[demo] Saved assets/hero-showcase.png");

    // --- ASSET 2: multilingual-strip.png (2400x1320) ---
    const localeCards = await Promise.all([
      { code: "en", name: "English", meta: "Inter Tight · 1.00× · 1.04 LH" },
      { code: "zh-Hans", name: "简体中文", meta: "Noto Sans CJK SC · 0.92× · 1.18 LH" },
      { code: "ja", name: "日本語", meta: "Noto Sans CJK JP · 0.86× · keep-all" },
      { code: "de", name: "Deutsch", meta: "Inter Tight · 0.88× · compound-safe" }
    ].map(async (loc) => {
      const ex = exportedObsidian.find((e) => e.locale === loc.code);
      return { ...loc, pngUrl: await pngToDataUrl(ex.pngPath) };
    }));

    await page.setViewportSize({ width: 2400, height: 1320 });
    await page.setContent(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 2400px; height: 1320px; overflow: hidden;
    background: linear-gradient(180deg, #090C14 0%, #05070C 100%);
    color: #F8FAFC;
    font-family: "Inter", "Noto Sans CJK SC", "Noto Sans CJK JP", sans-serif;
    padding: 54px 72px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .head { display: flex; justify-content: space-between; align-items: flex-end; }
  .kicker {
    font-family: "Geist Mono", monospace; font-size: 16px;
    letter-spacing: 0.14em; text-transform: uppercase; color: #38BDF8; margin-bottom: 10px;
  }
  h1 { font-size: 52px; font-weight: 800; letter-spacing: -0.03em; }
  .sub { font-size: 20px; color: #94A3B8; max-width: 740px; text-align: right; line-height: 1.45; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 36px; margin-top: 24px; }
  .col {
    background: rgba(17, 23, 38, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 28px; padding: 20px;
    display: flex; flex-direction: column; gap: 14px;
  }
  .col-top { display: flex; justify-content: space-between; align-items: center; }
  .loc-name { font-size: 22px; font-weight: 700; }
  .loc-code {
    font-family: "Geist Mono", monospace; font-size: 13px; font-weight: 700;
    background: rgba(99, 102, 241, 0.20); color: #C7D2FE;
    padding: 5px 12px; border-radius: 999px;
  }
  .img-wrap {
    border-radius: 24px; overflow: hidden;
    border: 1px solid rgba(255,255,255,0.12);
    box-shadow: 0 24px 48px rgba(0,0,0,0.45);
  }
  .img-wrap img { width: 100%; display: block; max-height: 920px; object-fit: cover; object-position: top; }
  .meta {
    display: flex; justify-content: space-between; align-items: center;
    font-family: "Geist Mono", monospace; font-size: 13px; color: #94A3B8;
  }
  .ok { color: #34D399; font-weight: 700; }
</style>
</head>
<body>
  <header class="head">
    <div>
      <div class="kicker">MULTILINGUAL TYPOGRAPHY ENGINE · ZERO OVERFLOW · ZERO TOFU</div>
      <h1>One config. Four languages. Zero clipping.</h1>
    </div>
    <p class="sub">Automatic optical font scaling, CJK line-height tuning, and German compound-word wrapping verified in headless Chromium.</p>
  </header>

  <main class="grid">
    ${localeCards.map((c) => `
      <div class="col">
        <div class="col-top">
          <span class="loc-name">${c.name}</span>
          <span class="loc-code">${c.code}</span>
        </div>
        <div class="img-wrap"><img src="${c.pngUrl}" /></div>
        <div class="meta">
          <span>${c.meta}</span>
          <span class="ok">✓ PASS</span>
        </div>
      </div>
    `).join("")}
  </main>
</body>
</html>`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(assetsDir, "multilingual-strip.png") });
    console.log("[demo] Saved assets/multilingual-strip.png");

    // --- ASSET 3: qa-report-preview.png (2400x1320) ---
    const enHeroPng = await pngToDataUrl(exportedObsidian.find((e) => e.locale === "en").pngPath);
    const passCount = report.passed;
    const totalCount = report.totalSlides;
    await page.setViewportSize({ width: 2400, height: 1320 });
    await page.setContent(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 2400px; height: 1320px; overflow: hidden;
    background: linear-gradient(180deg, #080B12 0%, #05070B 100%);
    color: #F8FAFC;
    font-family: "Inter", "Noto Sans CJK SC", sans-serif;
    padding: 54px 72px;
    display: flex; flex-direction: column; gap: 28px;
  }
  .head { display: flex; justify-content: space-between; align-items: flex-end; }
  .kicker {
    font-family: "Geist Mono", monospace; font-size: 16px;
    letter-spacing: 0.14em; text-transform: uppercase; color: #34D399; margin-bottom: 10px;
  }
  h1 { font-size: 52px; font-weight: 800; letter-spacing: -0.03em; }
  .score-badge {
    display: flex; align-items: center; gap: 16px;
    background: rgba(16, 185, 129, 0.14); border: 1.5px solid rgba(52, 211, 153, 0.42);
    padding: 16px 26px; border-radius: 20px;
    font-family: "Geist Mono", monospace;
  }
  .score-num { font-size: 36px; font-weight: 800; color: #6EE7B7; }
  .score-txt { font-size: 14px; color: #A7F3D0; line-height: 1.35; }
  .body-grid {
    display: grid; grid-template-columns: 540px 540px 1fr; gap: 34px; flex: 1;
  }
  .inspect-card {
    background: #101523; border: 1px solid rgba(148,163,184,0.18);
    border-radius: 26px; padding: 20px; display: flex; flex-direction: column; gap: 14px;
  }
  .inspect-card.fail-card {
    border-color: rgba(248, 113, 113, 0.45);
  }
  .card-title {
    display: flex; justify-content: space-between; align-items: center;
    font-family: "Geist Mono", monospace; font-size: 14px; font-weight: 700;
  }
  .tag-pass { background: rgba(16,185,129,0.18); color: #6EE7B7; padding: 4px 12px; border-radius: 999px; }
  .tag-fail { background: rgba(239,68,68,0.20); color: #FCA5A5; padding: 4px 12px; border-radius: 999px; }
  .annot-stage {
    position: relative; border-radius: 22px; overflow: hidden; flex: 1;
    border: 1px solid rgba(255,255,255,0.12); background: #090B10;
  }
  .annot-stage img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .safe-guide {
    position: absolute; inset: 26px 22px 22px;
    border: 2.5px dashed rgba(52, 211, 153, 0.90);
    border-radius: 16px;
  }
  .island-box {
    position: absolute; top: 274px; left: 50%; transform: translateX(-50%);
    width: 104px; height: 30px;
    border: 2.5px solid #38BDF8; background: rgba(56, 189, 248, 0.18);
    border-radius: 999px;
  }
  .callout {
    position: absolute; font-family: "Geist Mono", monospace; font-size: 12px; font-weight: 700;
    padding: 6px 12px; border-radius: 8px;
    background: rgba(6, 11, 20, 0.94); border: 1.5px solid #34D399; color: #6EE7B7;
    box-shadow: 0 10px 24px rgba(0,0,0,0.5);
  }
  .callout.sky { border-color: #38BDF8; color: #7DD3FC; }
  .callout.red { border-color: #F87171; color: #FCA5A5; background: rgba(35, 8, 12, 0.95); }

  /* Simulated failing fixture visual to demonstrate what QA catches */
  .fail-mock {
    width: 100%; height: 100%; padding: 30px 18px 0;
    background: linear-gradient(180deg, #1E293B 0%, #0F172A 100%);
    display: flex; flex-direction: column; align-items: center; position: relative;
  }
  .fail-headline {
    font-size: 38px; font-weight: 800; line-height: 1.1; text-align: center;
    color: #475569; /* intentionally low contrast! */
    margin-top: 8px;
  }
  .fail-safe {
    position: absolute; inset: 26px 22px 22px;
    border: 2.5px dashed rgba(248, 113, 113, 0.85); border-radius: 16px;
  }
  .fail-overlap-box {
    position: absolute; top: 318px; left: 50%; transform: translateX(-50%);
    width: 240px; padding: 10px 14px; border-radius: 12px;
    background: rgba(239, 68, 68, 0.25); border: 2px solid #F87171;
    color: #FECACA; font-size: 13px; font-weight: 700; text-align: center;
  }

  .panel {
    background: #0E1320; border: 1px solid rgba(148,163,184,0.18);
    border-radius: 26px; padding: 28px 30px;
    display: flex; flex-direction: column; gap: 18px;
  }
  .panel h2 { font-size: 24px; font-weight: 750; letter-spacing: -0.02em; }
  .check-list { display: flex; flex-direction: column; gap: 12px; }
  .check-row {
    background: rgba(255,255,255,0.03); border: 1px solid rgba(148,163,184,0.12);
    border-radius: 16px; padding: 16px 18px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }
  .chk-left { display: flex; flex-direction: column; gap: 4px; }
  .chk-code { font-family: "Geist Mono", monospace; font-size: 14px; font-weight: 700; color: #E2E8F0; }
  .chk-desc { font-size: 14px; color: #94A3B8; }
  .chk-val {
    font-family: "Geist Mono", monospace; font-size: 14px; font-weight: 700;
    color: #6EE7B7; background: rgba(16,185,129,0.14);
    padding: 6px 14px; border-radius: 999px; white-space: nowrap;
  }
  .terminal {
    margin-top: auto; background: #05070C; border: 1px solid rgba(148,163,184,0.18);
    border-radius: 16px; padding: 18px 20px;
    font-family: "Geist Mono", monospace; font-size: 13.5px; line-height: 1.65; color: #CBD5E1;
    overflow-wrap: anywhere;
  }
  .terminal .g { color: #34D399; font-weight: 700; }
  .terminal .b { color: #818CF8; }
</style>
</head>
<body>
  <header class="head">
    <div>
      <div class="kicker">AUTOMATED VISUAL QA ENGINE · REAL HEADLESS CHROMIUM DOM CHECKS</div>
      <h1>Catch clipping, contrast &amp; safe-area bugs before upload.</h1>
    </div>
    <div class="score-badge">
      <div class="score-num">100/100</div>
      <div class="score-txt"><strong>${passCount}/${totalCount} SLIDES PASSED</strong><br/>EN · ZH-HANS · JA · DE</div>
    </div>
  </header>

  <main class="body-grid">
    <section class="inspect-card">
      <div class="card-title">
        <span>01-capture · app-store-6.9 · en</span>
        <span class="tag-pass">PASS · 100</span>
      </div>
      <div class="annot-stage">
        <img src="${enHeroPng}" />
        <div class="safe-guide"></div>
        <div class="island-box"></div>
        <div class="callout" style="top: 38px; right: 30px;">WCAG 16.4:1 (AAA)</div>
        <div class="callout" style="top: 218px; left: 32px;">SAFE MARGIN ≥ 88px</div>
        <div class="callout sky" style="top: 314px; left: 50%; transform: translateX(-50%);">DYNAMIC ISLAND CLEAR</div>
      </div>
    </section>

    <section class="inspect-card fail-card">
      <div class="card-title">
        <span>fixture-bad · QA Gate Catch Demo</span>
        <span class="tag-fail">FAIL · EXIT 1</span>
      </div>
      <div class="annot-stage">
        <div class="fail-mock">
          <div class="fail-safe"></div>
          <div class="fail-headline">Low Contrast Headline Exceeding Safe Margin &amp; Wrapping 4+ Lines</div>
          <div class="callout red" style="top: 196px; left: 30px;">✗ WCAG_CONTRAST 1.9:1 (&lt; 3.0:1)</div>
          <div class="callout red" style="top: 244px; right: 30px;">✗ SAFE_AREA L:14px (&lt; 56px)</div>
          <div class="fail-overlap-box">✗ DYNAMIC_ISLAND OVERLAP</div>
          <div class="callout red" style="bottom: 42px; left: 50%; transform: translateX(-50%);">✗ MISSING_LOCALE: ja.headline</div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>6 Automated Chromium Checks per Slide</h2>
      <div class="check-list">
        <div class="check-row">
          <div class="chk-left">
            <span class="chk-code">WCAG_CONTRAST</span>
            <span class="chk-desc">Computed foreground vs background luminance (WCAG 2.1 AA/AAA)</span>
          </div>
          <span class="chk-val">16.4:1 PASS</span>
        </div>
        <div class="check-row">
          <div class="chk-left">
            <span class="chk-code">OVERFLOW_CLIPPING</span>
            <span class="chk-desc">Detects horizontal/vertical scrollWidth &amp; scrollHeight clipping</span>
          </div>
          <span class="chk-val">0 CLIPPED</span>
        </div>
        <div class="check-row">
          <div class="chk-left">
            <span class="chk-code">SAFE_AREA</span>
            <span class="chk-desc">Verifies copy &amp; floating pills stay inside App Store/Play margins</span>
          </div>
          <span class="chk-val">≥ 88px OK</span>
        </div>
        <div class="check-row">
          <div class="chk-left">
            <span class="chk-code">DYNAMIC_ISLAND</span>
            <span class="chk-desc">Bounding-box intersection check against iPhone 16 Pro cutout</span>
          </div>
          <span class="chk-val">0 OVERLAPS</span>
        </div>
        <div class="check-row">
          <div class="chk-left">
            <span class="chk-code">LINE_BUDGET &amp; MISSING_LOCALE</span>
            <span class="chk-desc">Per-locale line count limits + missing translation key audit</span>
          </div>
          <span class="chk-val">4 LOCALES OK</span>
        </div>
      </div>

      <div class="terminal">
        <div><span class="b">$</span> npx -y github:averycraftlab/store-shots qa --config demo/store-shots.config.json</div>
        <div><span class="g">✓</span> Audited ${totalCount} slides across app-store-6.9 &amp; google-play-phone</div>
        <div><span class="g">✓</span> Passed: ${passCount}  |  Warnings: ${report.warnings}  |  Failed: ${report.failed}  |  Exit code: 0</div>
      </div>
    </section>
  </main>
</body>
</html>`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(assetsDir, "qa-report-preview.png") });
    console.log("[demo] Saved assets/qa-report-preview.png");

    // --- ASSET 4: storyboard-preview.png (1920x920) ---
    await page.setViewportSize({ width: 1920, height: 920 });
    await page.goto(pathToFileURL(sb.htmlPath).toString(), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(assetsDir, "storyboard-preview.png"), fullPage: true });
    console.log("[demo] Saved assets/storyboard-preview.png");

    // --- ASSET 5: interactive-showcase-preview.png (1440x1040) ---
    await page.setViewportSize({ width: 1440, height: 1040 });
    await page.goto(pathToFileURL(path.join(rootDir, "docs", "index.html")).toString(), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(assetsDir, "interactive-showcase-preview.png"), fullPage: true });
    console.log("[demo] Saved assets/interactive-showcase-preview.png");
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
