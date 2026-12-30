<div align="center">

# store-shots

**把正在运行的 App 一键变成 App Store / Google Play 多语言截图组与预览视频分镜。**

可编辑 HTML/CSS 工程输出 · 精致设备外框 · Playwright 自动视觉质检 · CLI + Agent Skill · **纯本地 MIT 开源**

[English](./README.md) · [简体中文](./README.zh-CN.md) · [交互式展示页](https://averycraftlab.github.io/store-shots/) · [代码仓库](https://github.com/averycraftlab/store-shots)

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-6366f1.svg)](#快速开始)
[![100% 本地运行](https://img.shields.io/badge/Local-100%25%20%E7%BA%AF%E6%9C%AC%E5%9C%B0-0ea5e9.svg)](#为什么选择-store-shots)

<br />

<img src="./assets/hero-showcase.png" alt="store-shots 首屏展示 — 5 张 App Store 高清截图组" width="100%" />

</div>

---

## 为什么选择 store-shots？

传统应用商店截图工具大多强绑定云端编辑器、按导出次数收积分，而且一旦切换到德语、日语或中文，标题溢出、对比度不足、灵动岛遮挡全靠肉眼排查。

**store-shots** 用设计工程化的方式解决上架素材生产：

- **一句话安装（CLI + Agent Skill）** — 既支持命令行一键运行，也内置标准 `skills/store-shots/SKILL.md`，直接接入 Claude Code / Cursor / Codex / Grok Bot。
- **纯本地 MIT、零账号积分、零云端锁定** — 基于本地 Chromium / Playwright 渲染，离线可用，无任何 SaaS 限制。
- **可编辑 HTML/CSS 工程输出** — 每张截图都是干净独立的 HTML + `tokens.css`，改文案、调字号、换配色后直接重导高清 PNG。
- **100% 模板开箱即渲染** — 内置 4 套 Studio 级主题（`editorial-light`、`obsidian-glow`、`cobalt-studio`、`bento-panoramic`）与 3 套设备外框（`iPhone 16 Pro Titanium`、`Pixel 9 Pro`、`iPad Pro 13"`）。
- **Playwright 自动视觉质检（Visual QA）** — 在真实无头浏览器中测量 DOM 盒模型与计算样式，自动拦截文本溢出截断、WCAG 对比度不足、安全区越界、灵动岛遮挡、行数超预算、缺译、缺失截图，以及设备样机比例被拉长（`DEVICE_PROPORTION`）。
- **App Preview / Play 预览视频分镜** — 同源配置一键生成 5 镜预览视频分镜（可编辑 HTML 分镜表 + JSON 节奏/转场/配音脚本）。

---

## 快速开始

```bash
# 1. 从本 GitHub 仓库运行 CLI
npx -y github:averycraftlab/store-shots init --name "PulseNote"

# 2. 从正在运行的 App 自动抓屏（也可直接把截图放进 screens/ 目录）
npx -y github:averycraftlab/store-shots capture --url http://127.0.0.1:4173

# 3. 生成可编辑 HTML/CSS 工程并运行自动视觉质检
npx -y github:averycraftlab/store-shots build
npx -y github:averycraftlab/store-shots qa

# 4. 导出像素级 App Store / Google Play 高清 PNG
npx -y github:averycraftlab/store-shots export

# 5. 生成预览视频分镜（HTML 联系表 + JSON 脚本）
npx -y github:averycraftlab/store-shots storyboard --locale zh-Hans
```

---

## 多语言排版引擎

针对英文、简体中文、日语、德语、西班牙语与阿拉伯语（RTL）内置字号光学缩放、CJK 行高微调与长词断行保护，确保同一套模板在各国商店都不溢出、无缺字方块。

<img src="./assets/multilingual-strip.png" alt="英/中/日/德多语言同屏排版对比" width="100%" />

---

## 自动视觉质检（Visual QA Gate）

运行 `store-shots qa` 会在真实 Chromium 中逐张检测，发现严重问题直接返回非零退出码（可接入 CI）：

| 检测项 | 检测内容 |
| :--- | :--- |
| `OVERFLOW_CLIPPING` | 检测标题/副标题横向或纵向溢出截断 |
| `WCAG_CONTRAST` | 计算真实 WCAG 2.1 对比度（正文 ≥ 4.5:1，大号标题 ≥ 3.0:1） |
| `SAFE_AREA` | 检查文案与悬浮数据卡片是否越过安全区边距 |
| `DYNAMIC_ISLAND` | 检查 iPhone 灵动岛区域是否与任何文案或徽章重叠 |
| `LINE_BUDGET` | 监控不同语言下标题折行是否超过预算 |
| `MISSING_LOCALE` | 拦截漏翻文案，避免上传 App Store Connect 后返工 |
| `MISSING_IMAGE` | 拦截设备框内缺失或损坏的应用截图 |
| `DEVICE_PROPORTION` | 拦截被纵向拉长的设备样机；手机外框高宽比须落在真实硬件范围 1.95–2.25 |

<img src="./assets/qa-report-preview.png" alt="Playwright 自动视觉质检可视化报告" width="100%" />

---

## 预览视频分镜（App Preview Storyboard）

自动生成符合 App Store 15–30 秒规范的 5 镜分镜表，包含每镜时长、转场动效、镜头提示、音效建议与多语言口播脚本：

<img src="./assets/storyboard-preview.png" alt="5 镜 App Preview 预览视频分镜" width="100%" />

---

## 交互式展示页

打开[在线交互式展示页](https://averycraftlab.github.io/store-shots/)，或在浏览器本地打开 `docs/index.html`，即可实时切换 4 套主题、4 种语言、App Store / Google Play 尺寸，并开关安全区参考线：

<img src="./assets/interactive-showcase-preview.png" alt="交互式展示页预览" width="100%" />

---

## 支持的商店尺寸预设

| 预设 ID | 目标商店 | 分辨率 | 设备外框 |
| :--- | :--- | :--- | :--- |
| `app-store-6.9` | App Store iPhone 6.9" | `1320 × 2868` | iPhone 16 Pro Titanium（含灵动岛） |
| `app-store-6.5` | App Store iPhone 6.5" | `1284 × 2778` | iPhone 16 Pro Titanium（含灵动岛） |
| `ipad-pro-13` | App Store iPad Pro 13" | `2064 × 2752` | iPad Pro 13" |
| `google-play-phone` | Google Play Phone | `1080 × 1920` | Pixel 9 Pro |

---

## 本地开发与测试

```bash
npm install
npm run build
npm test
npm run demo
```

## 开源协议

MIT © 2026 [averycraftlab](https://github.com/averycraftlab)
