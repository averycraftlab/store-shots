import type { ThemeId } from "./types.js";

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  /** Solid fallback color used for WCAG contrast calculation against background */
  bgBase: string;
  bgCss: string;
  textPrimary: string;
  textSecondary: string;
  eyebrowColor: string;
  eyebrowBg: string;
  eyebrowBorder: string;
  accent: string;
  accentSoft: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  frameFinish: "titanium-dark" | "titanium-natural" | "obsidian-matte";
  displayFontOverride?: string;
  displayWeight: number;
  headlineItalicAccent?: boolean;
  extraDecorHtml: string;
}

export const THEMES: Record<ThemeId, ThemeSpec> = {
  "editorial-light": {
    id: "editorial-light",
    name: "Sunlit Editorial",
    tagline: "Warm Craft-inspired sunlit ivory & sand paper palette with editorial serif italics",
    isDark: false,
    bgBase: "#F5EFE3",
    bgCss:
      "radial-gradient(125% 75% at 50% -8%, #FFFDF8 0%, #F5EFE3 48%, #E6D7BC 100%)",
    textPrimary: "#181512",
    textSecondary: "#4D463D",
    eyebrowColor: "#6B5229",
    eyebrowBg: "rgba(155, 114, 42, 0.10)",
    eyebrowBorder: "rgba(155, 114, 42, 0.22)",
    accent: "#9A6B1E",
    accentSoft: "rgba(154, 107, 30, 0.12)",
    cardBg: "rgba(255, 253, 249, 0.96)",
    cardBorder: "rgba(24, 21, 18, 0.08)",
    cardText: "#181512",
    cardMuted: "#5B5349",
    frameFinish: "obsidian-matte",
    displayFontOverride: '"Instrument Serif", "Fraunces", "Noto Serif CJK SC", "Noto Serif CJK JP", Georgia, serif',
    displayWeight: 400,
    headlineItalicAccent: true,
    extraDecorHtml: `
      <div class="decor-sunlit-halo"></div>
    `
  },
  "bento-panoramic": {
    id: "bento-panoramic",
    name: "Titanium Ice",
    tagline: "Opal & Copilot-inspired luminous sky-platinum studio backdrop with high-contrast dark titanium frame",
    isDark: false,
    bgBase: "#E3EEFF",
    bgCss:
      "radial-gradient(110% 68% at 50% 0%, #F7FAFF 0%, #E4EEFF 52%, #C7DCFF 100%)",
    textPrimary: "#0A1324",
    textSecondary: "#334766",
    eyebrowColor: "#1D4ED8",
    eyebrowBg: "rgba(37, 99, 235, 0.10)",
    eyebrowBorder: "rgba(37, 99, 235, 0.22)",
    accent: "#1D4ED8",
    accentSoft: "rgba(37, 99, 235, 0.12)",
    cardBg: "rgba(255, 255, 255, 0.96)",
    cardBorder: "rgba(15, 23, 42, 0.08)",
    cardText: "#0A1324",
    cardMuted: "#475569",
    frameFinish: "titanium-dark",
    displayWeight: 800,
    extraDecorHtml: `
      <div class="decor-ice-bloom"></div>
    `
  },
  "cobalt-studio": {
    id: "cobalt-studio",
    name: "Vivid Cobalt",
    tagline: "Things 3 & Apple consumer blue canvas with punchy white display type & floating studio cards",
    isDark: true,
    bgBase: "#2563EB",
    bgCss:
      "radial-gradient(115% 70% at 50% -10%, #60A5FA 0%, #3B82F6 36%, #1D4ED8 100%)",
    textPrimary: "#FFFFFF",
    textSecondary: "#E0EEFF",
    eyebrowColor: "#FFFFFF",
    eyebrowBg: "rgba(255, 255, 255, 0.16)",
    eyebrowBorder: "rgba(255, 255, 255, 0.30)",
    accent: "#BAE6FD",
    accentSoft: "rgba(186, 230, 253, 0.22)",
    cardBg: "rgba(255, 255, 255, 0.97)",
    cardBorder: "rgba(255, 255, 255, 0.65)",
    cardText: "#0F172A",
    cardMuted: "#475569",
    frameFinish: "obsidian-matte",
    displayFontOverride: '"Bricolage Grotesque", "Inter Tight", "Noto Sans CJK SC", "Noto Sans CJK JP", sans-serif',
    displayWeight: 800,
    extraDecorHtml: `
      <div class="decor-cobalt-arc"></div>
    `
  },
  "obsidian-glow": {
    id: "obsidian-glow",
    name: "Midnight Aurora",
    tagline: "Flighty-inspired deep midnight violet canvas with luminous rim-light separation around titanium",
    isDark: true,
    bgBase: "#120F24",
    bgCss:
      "radial-gradient(95% 58% at 50% 42%, rgba(124, 58, 237, 0.42) 0%, rgba(56, 189, 248, 0.14) 44%, rgba(18, 15, 36, 0) 76%), linear-gradient(180deg, #16112B 0%, #0D0B1A 100%)",
    textPrimary: "#FFFFFF",
    textSecondary: "#CBD5E1",
    eyebrowColor: "#DDD6FE",
    eyebrowBg: "rgba(167, 139, 250, 0.16)",
    eyebrowBorder: "rgba(196, 181, 253, 0.32)",
    accent: "#A78BFA",
    accentSoft: "rgba(167, 139, 250, 0.18)",
    cardBg: "rgba(23, 20, 42, 0.92)",
    cardBorder: "rgba(196, 181, 253, 0.28)",
    cardText: "#FFFFFF",
    cardMuted: "#CBD5E1",
    frameFinish: "titanium-natural",
    displayWeight: 800,
    extraDecorHtml: `
      <div class="decor-aurora-rim"></div>
    `
  }
};

export function getTheme(id: ThemeId): ThemeSpec {
  const theme = THEMES[id];
  if (!theme) {
    throw new Error(`Unknown theme '${id}'. Available: ${Object.keys(THEMES).join(", ")}`);
  }
  return theme;
}

export const ALL_THEMES = Object.keys(THEMES) as ThemeId[];
