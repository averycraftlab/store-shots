export type StoreTargetId =
  | "app-store-6.9"
  | "app-store-6.5"
  | "ipad-pro-13"
  | "google-play-phone";

export type ThemeId =
  | "editorial-light"
  | "obsidian-glow"
  | "cobalt-studio"
  | "bento-panoramic";

export type DeviceFrameId =
  | "iphone-16-pro"
  | "pixel-9-pro"
  | "ipad-pro-13";

export type SlideLayout =
  | "hero-bleed"
  | "popout-callout"
  | "editorial-flip"
  | "angled-macro"
  | "panoramic-bridge"
  | "hero-center"
  | "offset-right"
  | "offset-left"
  | "floating-cards"
  | "bottom-focus";

export interface LocalizedText {
  [locale: string]: string;
}

export interface MetricPill {
  label: LocalizedText | string;
  value: string;
  tone?: "accent" | "neutral" | "success";
}

export interface PopoutCard {
  icon?: string;
  title: LocalizedText | string;
  subtitle?: LocalizedText | string;
  badge?: string;
}

export interface SocialProofBadge {
  kind: "laurel" | "rating";
  primary: LocalizedText | string;
  secondary?: LocalizedText | string;
}

export interface SlideConfig {
  id: string;
  /** Path to captured screenshot (relative to project root) or URL route when using capture */
  screen: string;
  /** Optional route path appended to capture.baseUrl */
  route?: string;
  /** Optional wait selector during capture */
  waitForSelector?: string;
  eyebrow?: LocalizedText | string;
  headline: LocalizedText | string;
  /** Optional substring inside headline to highlight in italic / accent color */
  accentWord?: LocalizedText | string;
  subheadline?: LocalizedText | string;
  layout?: SlideLayout;
  badge?: LocalizedText | string;
  metrics?: MetricPill[];
  /** Oversized popped-out UI cards breaking outside the phone bezel (for popout-callout / angled-macro) */
  popoutCards?: PopoutCard[];
  /** Apple Design Award laurel or App Store star rating social proof */
  socialProof?: SocialProofBadge;
  /** Optional per-slide theme override */
  theme?: ThemeId;
  /** Optional storyboard beat metadata */
  storyboard?: {
    durationSec: number;
    transition: "cut" | "morph" | "slide-left" | "zoom-in" | "crossfade";
    motionCue: string;
    voiceover: LocalizedText | string;
    sfx?: string;
  };
}

export interface CaptureConfig {
  baseUrl: string;
  outputDir?: string;
  deviceScaleFactor?: number;
  waitMs?: number;
  colorScheme?: "light" | "dark";
}

export interface QaThresholds {
  minContrastNormal?: number;
  minContrastLarge?: number;
  maxHeadlineLines?: number;
  maxSubheadlineLines?: number;
  minSafeMarginPx?: number;
  checkMissingLocales?: boolean;
  checkDynamicIsland?: boolean;
}

export interface StoreShotsConfig {
  appName: string;
  tagline?: LocalizedText | string;
  theme: ThemeId;
  locales: string[];
  defaultLocale?: string;
  targets: StoreTargetId[];
  outputDir?: string;
  accentColor?: string;
  capture?: CaptureConfig;
  qa?: QaThresholds;
  slides: SlideConfig[];
}

export interface StoreTargetSpec {
  id: StoreTargetId;
  name: string;
  store: "app-store" | "google-play";
  width: number;
  height: number;
  device: DeviceFrameId;
  captureViewport: {
    width: number;
    height: number;
    deviceScaleFactor: number;
  };
  safeArea: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  hasDynamicIsland: boolean;
}

export interface LocaleTypography {
  locale: string;
  label: string;
  nativeName: string;
  dir: "ltr" | "rtl";
  fontSans: string;
  fontDisplay: string;
  fontMono: string;
  headlineScale: number;
  headlineLineHeight: number;
  headlineLetterSpacing: string;
  subheadlineScale: number;
  subheadlineLineHeight: number;
  maxHeadlineLines: number;
  wordBreak: "normal" | "keep-all" | "break-word";
}

export type QaSeverity = "pass" | "warn" | "fail";

export interface QaCheckItem {
  code:
    | "OVERFLOW_CLIPPING"
    | "WCAG_CONTRAST"
    | "SAFE_AREA"
    | "DYNAMIC_ISLAND"
    | "DEVICE_PROPORTION"
    | "LINE_BUDGET"
    | "MISSING_LOCALE"
    | "MISSING_IMAGE";
  severity: QaSeverity;
  message: string;
  selector?: string;
  measured?: string | number;
  expected?: string | number;
  rect?: { x: number; y: number; width: number; height: number };
}

export interface SlideQaReport {
  slideId: string;
  locale: string;
  target: StoreTargetId;
  htmlPath: string;
  status: QaSeverity;
  checks: QaCheckItem[];
  score: number;
}

export interface QaRunReport {
  generatedAt: string;
  configPath: string;
  totalSlides: number;
  passed: number;
  warnings: number;
  failed: number;
  overallStatus: QaSeverity;
  slides: SlideQaReport[];
}

export interface StoryboardBeat {
  index: number;
  slideId: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  transition: string;
  motionCue: string;
  headline: string;
  voiceover: string;
  sfx: string;
  screenImage: string;
}

export interface StoryboardOutput {
  appName: string;
  locale: string;
  totalDurationSec: number;
  aspectRatio: "9:16" | "16:9";
  beats: StoryboardBeat[];
  htmlPath: string;
  jsonPath: string;
}
