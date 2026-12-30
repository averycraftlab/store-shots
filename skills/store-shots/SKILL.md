---
name: store-shots
description: Turn any running web/mobile app or local screenshot assets into App Store & Google Play multilingual screenshot sets, editable HTML/CSS projects, automated Playwright Visual QA reports, and preview video storyboards. 100% local MIT.
---

# store-shots Agent Skill

Use `store-shots` whenever the user wants to generate, localize, QA, or export App Store (iPhone 6.9"/6.5", iPad Pro 13") and Google Play screenshots or App Preview video storyboards directly from a running app or existing screen PNGs.

## Core Guarantees
- **100% Local & MIT**: Zero accounts, zero credits, zero cloud lock-in.
- **Editable HTML/CSS Output**: Every slide compiles to standalone HTML + editable `tokens.css`.
- **Automated Visual QA Gate**: Runs real Chromium DOM/computed-style checks for text overflow/clipping, WCAG AA contrast, safe-area margins, Dynamic Island clearance, line-count budgets, and missing locale keys.
- **100% Out-of-the-Box Templates**: All 4 themes (`editorial-light`, `obsidian-glow`, `cobalt-studio`, `bento-panoramic`) render directly with no paid assets.

## Recommended Workflow

1. **Scaffold config** (if `store-shots.config.json` does not exist):
   ```bash
   npx -y github:averycraftlab/store-shots init --name "MyApp"
   ```
2. **Capture live running app screens** (optional if PNGs already exist in `screens/`):
   ```bash
   npx -y github:averycraftlab/store-shots capture --url http://127.0.0.1:4173
   ```
3. **Build editable HTML/CSS studio project**:
   ```bash
   npx -y github:averycraftlab/store-shots build --theme obsidian-glow --locale en,zh-Hans,ja,de
   ```
4. **Run Automated Visual QA** (exits non-zero if any slide fails):
   ```bash
   npx -y github:averycraftlab/store-shots qa
   ```
   Inspect `.store-shots/qa/qa-report.json`. Fix any flagged overflow, contrast, safe-area, or missing translation issues before exporting.
5. **Export pixel-exact PNGs**:
   ```bash
   npx -y github:averycraftlab/store-shots export
   ```
   Outputs App Store & Google Play PNGs to `.store-shots/exports/<target>/<locale>/<slide>.png`.
6. **Generate App Preview / Play Promo Video Storyboard**:
   ```bash
   npx -y github:averycraftlab/store-shots storyboard --locale en
   ```

## Available Presets
- **Targets**: `app-store-6.9` (1320×2868), `app-store-6.5` (1284×2778), `ipad-pro-13` (2064×2752), `google-play-phone` (1080×1920)
- **Themes**: `editorial-light`, `obsidian-glow`, `cobalt-studio`, `bento-panoramic`
- **Locales**: `en`, `zh-Hans`, `ja`, `de`, `es`, `ar` (RTL)
