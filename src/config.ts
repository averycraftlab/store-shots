import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import type { StoreShotsConfig, StoreTargetId, ThemeId } from "./types.js";
import { ALL_STORE_TARGETS } from "./presets.js";

const VALID_THEMES: ThemeId[] = [
  "editorial-light",
  "obsidian-glow",
  "cobalt-studio",
  "bento-panoramic"
];

export interface LoadedConfig {
  config: StoreShotsConfig;
  configPath: string;
  projectDir: string;
}

export function validateConfig(raw: unknown): StoreShotsConfig {
  if (!raw || typeof raw !== "object") {
    throw new Error("Config must be a JSON object.");
  }
  const obj = raw as Partial<StoreShotsConfig>;

  if (!obj.appName || typeof obj.appName !== "string") {
    throw new Error("Config requires a non-empty string 'appName'.");
  }
  const theme: ThemeId = (obj.theme ?? "obsidian-glow") as ThemeId;
  if (!VALID_THEMES.includes(theme)) {
    throw new Error(`Invalid theme '${theme}'. Valid themes: ${VALID_THEMES.join(", ")}`);
  }
  const locales = Array.isArray(obj.locales) && obj.locales.length > 0 ? obj.locales : ["en"];
  const targets = (
    Array.isArray(obj.targets) && obj.targets.length > 0 ? obj.targets : ["app-store-6.9"]
  ) as StoreTargetId[];

  for (const target of targets) {
    if (!ALL_STORE_TARGETS.includes(target)) {
      throw new Error(`Invalid store target '${target}'. Valid targets: ${ALL_STORE_TARGETS.join(", ")}`);
    }
  }

  if (!Array.isArray(obj.slides) || obj.slides.length === 0) {
    throw new Error("Config requires at least one entry in 'slides'.");
  }

  for (const [idx, slide] of obj.slides.entries()) {
    if (!slide.id || typeof slide.id !== "string") {
      throw new Error(`Slide at index ${idx} requires a string 'id'.`);
    }
    if (!slide.screen || typeof slide.screen !== "string") {
      throw new Error(`Slide '${slide.id}' requires a string 'screen' path.`);
    }
    if (!slide.headline) {
      throw new Error(`Slide '${slide.id}' requires a 'headline'.`);
    }
    if (slide.theme && !VALID_THEMES.includes(slide.theme)) {
      throw new Error(`Slide '${slide.id}' has invalid theme '${slide.theme}'.`);
    }
  }

  return {
    appName: obj.appName,
    tagline: obj.tagline,
    theme,
    locales,
    defaultLocale: obj.defaultLocale ?? locales[0] ?? "en",
    targets,
    outputDir: obj.outputDir ?? ".store-shots",
    accentColor: obj.accentColor,
    capture: obj.capture,
    qa: {
      minContrastNormal: obj.qa?.minContrastNormal ?? 4.5,
      minContrastLarge: obj.qa?.minContrastLarge ?? 3.0,
      maxHeadlineLines: obj.qa?.maxHeadlineLines ?? 3,
      maxSubheadlineLines: obj.qa?.maxSubheadlineLines ?? 3,
      minSafeMarginPx: obj.qa?.minSafeMarginPx ?? 56,
      checkMissingLocales: obj.qa?.checkMissingLocales ?? true,
      checkDynamicIsland: obj.qa?.checkDynamicIsland ?? true
    },
    slides: obj.slides
  };
}

export async function loadConfig(configPath: string): Promise<LoadedConfig> {
  const absPath = path.resolve(configPath);
  const rawText = await readFile(absPath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Failed to parse JSON config at ${absPath}: ${(err as Error).message}`);
  }
  const config = validateConfig(parsed);
  return {
    config,
    configPath: absPath,
    projectDir: path.dirname(absPath)
  };
}

export function createStarterConfig(appName = "MyApp"): StoreShotsConfig {
  return {
    appName,
    tagline: {
      en: "Speak ideas. Ship clarity.",
      "zh-Hans": "开口即灵感，清晰即刻交付。"
    },
    theme: "obsidian-glow",
    locales: ["en", "zh-Hans", "ja", "de"],
    defaultLocale: "en",
    targets: ["app-store-6.9", "google-play-phone"],
    outputDir: ".store-shots",
    capture: {
      baseUrl: "http://127.0.0.1:4173",
      outputDir: "screens",
      deviceScaleFactor: 3,
      waitMs: 300
    },
    slides: [
      {
        id: "01-hero",
        screen: "screens/01-hero.png",
        route: "/?screen=home",
        layout: "hero-center",
        eyebrow: {
          en: "VOICE TO STRUCTURE",
          "zh-Hans": "语音秒变结构化笔记",
          ja: "声をそのまま構造化",
          de: "SPRACHE ZU STRUKTUR"
        },
        headline: {
          en: "Capture every thought before it fades",
          "zh-Hans": "灵感闪现瞬间，一键留住",
          ja: "ひらめきを逃さず、瞬時に記録",
          de: "Jeden Gedanken sofort festhalten"
        },
        subheadline: {
          en: "Whisper-fast voice capture that turns messy memos into clean action items.",
          "zh-Hans": "轻声一说，自动整理成待办与要点。",
          ja: "ささやくだけで、要点とタスクへ自動整理。",
          de: "Sprachnotizen werden automatisch zu klaren Aufgaben."
        }
      }
    ]
  };
}

export async function scaffoldProject(targetDir: string, appName = "MyApp"): Promise<string> {
  const absDir = path.resolve(targetDir);
  await mkdir(path.join(absDir, "screens"), { recursive: true });
  const configPath = path.join(absDir, "store-shots.config.json");
  const starter = createStarterConfig(appName);
  await writeFile(configPath, JSON.stringify(starter, null, 2) + "\n", "utf8");
  return configPath;
}
