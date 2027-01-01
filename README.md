<div align="center">

# store-shots

**Turn any running app into App Store & Google Play multilingual screenshot sets and preview video storyboards — in one command.**

Editable HTML/CSS project output · Crisp device frames · Playwright Visual QA · CLI + Agent Skill · **100% Local MIT**

[English](./README.md) · [简体中文](./README.zh-CN.md) · [Interactive Showcase](https://averycraftlab.github.io/store-shots/) · [Repository](https://github.com/averycraftlab/store-shots)

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-6366f1.svg)](#quick-start)
[![Zero Cloud Lock-in](https://img.shields.io/badge/Local-100%25%20Offline-0ea5e9.svg)](#why-store-shots)

<br />

<img src="./assets/hero-showcase.png" alt="store-shots Hero Showcase — 5-slide App Store set" width="100%" />

</div>

---

## Why store-shots?

Most App Store screenshot tools lock you inside drag-and-drop web editors, charge per-export credits, and break silently when German or Japanese copy wraps to 4 lines.

**store-shots** treats store marketing assets like software engineering:

- **One-line CLI + Agent Skill** — Works from your terminal or directly inside Claude Code, Cursor, Codex, and Grok Bot (`skills/store-shots/SKILL.md`).
- **100% Local & MIT** — Zero accounts, zero credits, zero cloud lock-in. Runs on your own Chromium via Playwright.
- **Editable HTML/CSS Project Output** — Every screenshot is a clean, standalone HTML file + `tokens.css`. Tweak any headline, spacing, or color in code and re-export pixel-exact PNGs.
- **100% Templates Renderable Out of the Box** — 4 studio-grade themes (`editorial-light`, `obsidian-glow`, `cobalt-studio`, `bento-panoramic`) and 3 crisp device frames (`iPhone 16 Pro Titanium`, `Pixel 9 Pro`, `iPad Pro 13"`).
- **Automated Playwright Visual QA** — Real headless-browser checks for text clipping/overflow, WCAG 2.1 AA contrast ratios, safe-area margins, Dynamic Island clearance, line-count budgets, missing translations, missing screenshots, and device-frame proportions (`DEVICE_PROPORTION`).
- **Preview Video Storyboards** — Auto-generates an editable 5-beat App Preview / Google Play Promo storyboard with timing, transitions, motion cues, and localized voiceover scripts.

---

## Quick Start

```bash
# 1. Run the CLI from this GitHub repository
npx -y github:averycraftlab/store-shots init --name "PulseNote"

# 2. Capture live screens from your running app (optional — or drop PNGs into screens/)
npx -y github:averycraftlab/store-shots capture --url http://127.0.0.1:4173

# 3. Build editable HTML/CSS studio + run Automated Visual QA
npx -y github:averycraftlab/store-shots build
npx -y github:averycraftlab/store-shots qa

# 4. Export pixel-accurate App Store & Google Play PNGs
npx -y github:averycraftlab/store-shots export

# 5. Generate App Preview video storyboard (HTML + JSON script)
npx -y github:averycraftlab/store-shots storyboard --locale en
```

### Install as an Agent Skill

Copy `skills/store-shots/` into your agent skills directory (Claude Code / Cursor / Codex / Grok Bot), then simply ask:

> *"Capture my running app at http://localhost:4173, build localized App Store 6.9\" and Google Play screenshots in EN/ZH/JA/DE with the obsidian-glow theme, run Visual QA, and export PNGs."*

---

## Multilingual Typography Engine

Built-in optical scaling, CJK line-height & `line-break` tuning, German compound-word protection, and RTL (`ar`) layout support — zero overflow, zero tofu.

<img src="./assets/multilingual-strip.png" alt="Multilingual comparison across English, Simplified Chinese, Japanese, and German" width="100%" />

---

## Automated Visual QA Gate

`store-shots qa` opens every generated slide in headless Chromium, measures actual DOM bounding boxes and computed styles, and exits non-zero in CI if anything fails:

| Check | What It Verifies |
| :--- | :--- |
| `OVERFLOW_CLIPPING` | Detects horizontal/vertical scroll overflow or clipped headlines |
| `WCAG_CONTRAST` | Computes true WCAG 2.1 contrast ratio (AA ≥ 4.5:1 normal / ≥ 3.0:1 large) |
| `SAFE_AREA` | Verifies copy & floating metric pills stay inside store safe margins |
| `DYNAMIC_ISLAND` | Confirms zero text or badge overlap with the iPhone Dynamic Island cutout |
| `LINE_BUDGET` | Flags headlines/subheadlines exceeding per-locale line budgets |
| `MISSING_LOCALE` | Catches missing translations before you upload to App Store Connect |
| `MISSING_IMAGE` | Catches missing or broken captured screen images inside the device frame |
| `DEVICE_PROPORTION` | Rejects stretched device mockups; phone frames must stay within real hardware aspect ratio (height/width 1.95–2.25) |

<img src="./assets/qa-report-preview.png" alt="Automated Visual QA overlay and pass/fail checks" width="100%" />

---

## App Preview Video Storyboard

Turn the same config into an editable 15–30s App Preview / Google Play Promo storyboard with beat durations, transitions, motion cues, SFX notes, and localized voiceover scripts:

<img src="./assets/storyboard-preview.png" alt="5-beat App Preview video storyboard" width="100%" />

---

## Interactive Showcase

Open the [live interactive showcase](https://averycraftlab.github.io/store-shots/) or `docs/index.html` locally to switch themes, locales, store targets, and toggle the safe-area guides:

<img src="./assets/interactive-showcase-preview.png" alt="Interactive showcase page preview" width="100%" />

---

## Supported Store Presets

| Preset ID | Store | Resolution | Device Frame |
| :--- | :--- | :--- | :--- |
| `app-store-6.9` | App Store iPhone 6.9" | `1320 × 2868` | iPhone 16 Pro Titanium (Dynamic Island) |
| `app-store-6.5` | App Store iPhone 6.5" | `1284 × 2778` | iPhone 16 Pro Titanium (Dynamic Island) |
| `ipad-pro-13` | App Store iPad Pro 13" | `2064 × 2752` | iPad Pro 13" |
| `google-play-phone` | Google Play Phone | `1080 × 1920` | Pixel 9 Pro |

---

## Development

```bash
npm install
npm run build
npm test
npm run demo
```

## License

MIT © 2026 [averycraftlab](https://github.com/averycraftlab)
