import type { LocaleTypography, LocalizedText } from "./types.js";

const BASE_MONO = '"Geist Mono", "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

export const LOCALE_TYPOGRAPHY: Record<string, LocaleTypography> = {
  en: {
    locale: "en",
    label: "English",
    nativeName: "English",
    dir: "ltr",
    fontSans: '"Inter", "Instrument Sans", "DM Sans", system-ui, sans-serif',
    fontDisplay: '"Inter Tight", "Bricolage Grotesque", "Inter", system-ui, sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 1.0,
    headlineLineHeight: 1.04,
    headlineLetterSpacing: "-0.035em",
    subheadlineScale: 1.0,
    subheadlineLineHeight: 1.4,
    maxHeadlineLines: 3,
    wordBreak: "normal"
  },
  "zh-Hans": {
    locale: "zh-Hans",
    label: "Chinese (Simplified)",
    nativeName: "简体中文",
    dir: "ltr",
    fontSans: '"Noto Sans CJK SC", "Noto Sans SC", "Inter", sans-serif',
    fontDisplay: '"Noto Sans CJK SC", "Noto Sans SC", "Inter Tight", sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 0.92,
    headlineLineHeight: 1.18,
    headlineLetterSpacing: "-0.015em",
    subheadlineScale: 0.95,
    subheadlineLineHeight: 1.52,
    maxHeadlineLines: 2,
    wordBreak: "normal"
  },
  ja: {
    locale: "ja",
    label: "Japanese",
    nativeName: "日本語",
    dir: "ltr",
    fontSans: '"Noto Sans CJK JP", "Inter", sans-serif',
    fontDisplay: '"Noto Sans CJK JP", "Inter Tight", sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 0.86,
    headlineLineHeight: 1.22,
    headlineLetterSpacing: "-0.01em",
    subheadlineScale: 0.92,
    subheadlineLineHeight: 1.55,
    maxHeadlineLines: 3,
    wordBreak: "keep-all"
  },
  de: {
    locale: "de",
    label: "German",
    nativeName: "Deutsch",
    dir: "ltr",
    fontSans: '"Inter", "Instrument Sans", "DM Sans", system-ui, sans-serif',
    fontDisplay: '"Inter Tight", "Inter", system-ui, sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 0.88,
    headlineLineHeight: 1.08,
    headlineLetterSpacing: "-0.03em",
    subheadlineScale: 0.94,
    subheadlineLineHeight: 1.42,
    maxHeadlineLines: 3,
    wordBreak: "break-word"
  },
  es: {
    locale: "es",
    label: "Spanish",
    nativeName: "Español",
    dir: "ltr",
    fontSans: '"Inter", "Instrument Sans", "DM Sans", system-ui, sans-serif',
    fontDisplay: '"Inter Tight", "Inter", system-ui, sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 0.92,
    headlineLineHeight: 1.08,
    headlineLetterSpacing: "-0.03em",
    subheadlineScale: 0.96,
    subheadlineLineHeight: 1.42,
    maxHeadlineLines: 3,
    wordBreak: "normal"
  },
  ar: {
    locale: "ar",
    label: "Arabic",
    nativeName: "العربية",
    dir: "rtl",
    fontSans: '"Noto Sans Arabic", "Inter", sans-serif',
    fontDisplay: '"Noto Sans Arabic", "Inter", sans-serif',
    fontMono: BASE_MONO,
    headlineScale: 0.9,
    headlineLineHeight: 1.28,
    headlineLetterSpacing: "0em",
    subheadlineScale: 0.94,
    subheadlineLineHeight: 1.55,
    maxHeadlineLines: 3,
    wordBreak: "normal"
  }
};

export function getLocaleTypography(locale: string): LocaleTypography {
  const exact = LOCALE_TYPOGRAPHY[locale];
  if (exact) return exact;
  const prefix = locale.split("-")[0] ?? "en";
  if (prefix === "zh") return LOCALE_TYPOGRAPHY["zh-Hans"]!;
  if (LOCALE_TYPOGRAPHY[prefix]) return LOCALE_TYPOGRAPHY[prefix]!;
  return {
    ...LOCALE_TYPOGRAPHY.en!,
    locale,
    label: locale,
    nativeName: locale
  };
}

export function resolveLocalizedText(
  value: LocalizedText | string | undefined,
  locale: string,
  fallbackLocale = "en"
): { text: string; missing: boolean } {
  if (value === undefined) return { text: "", missing: false };
  if (typeof value === "string") return { text: value, missing: false };
  if (typeof value[locale] === "string" && value[locale]!.trim().length > 0) {
    return { text: value[locale]!, missing: false };
  }
  if (typeof value[fallbackLocale] === "string" && value[fallbackLocale]!.trim().length > 0) {
    return { text: value[fallbackLocale]!, missing: true };
  }
  const first = Object.values(value).find((v) => typeof v === "string" && v.trim().length > 0);
  return { text: first ?? "", missing: true };
}
