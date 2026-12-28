#!/usr/bin/env node
import path from "node:path";
import { loadConfig, scaffoldProject } from "./config.js";
import { captureAppScreens } from "./capture.js";
import { buildProject } from "./builder.js";
import { exportSlidesToPng } from "./exporter.js";
import { formatQaTable, runVisualQa } from "./qa.js";
import { generateStoryboard } from "./storyboard.js";
import type { StoreTargetId, ThemeId } from "./types.js";

const VERSION = "0.1.0";

function printHelp(): void {
  console.log(`
store-shots v${VERSION} — App Store & Google Play Screenshot Studio + Visual QA

Usage:
  store-shots <command> [options]

Commands:
  init [dir]          Scaffold store-shots.config.json & screens/ folder
  capture             Capture live app screens via Playwright at device viewports
  build               Generate editable HTML/CSS project + local Studio Workbench
  export              Render pixel-accurate PNGs via Chromium
  qa                  Run Automated Visual QA in Chromium (exits non-zero on fail)
  storyboard          Generate editable App Preview / Play Promo video storyboard

Options:
  -c, --config <path> Path to store-shots.config.json (default: ./store-shots.config.json)
  -o, --out <dir>     Output directory override
  -u, --url <url>     Base URL override for capture
  --locale <code,...> Filter locales (e.g. en,zh-Hans)
  --target <id,...>   Filter targets (app-store-6.9, app-store-6.5, ipad-pro-13, google-play-phone)
  --theme <id>        Override theme (editorial-light, obsidian-glow, cobalt-studio, bento-panoramic)
  --scale <number>    Export scale factor (default: 1)
  --name <string>     App name for 'init'
  -v, --version       Print version
  -h, --help          Show this help
`);
}

interface ParsedArgs {
  command?: string;
  positional: string[];
  flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  let i = 0;
  while (i < argv.length) {
    const arg = argv[i]!;
    if (arg === "-h" || arg === "--help") {
      flags.help = true;
    } else if (arg === "-v" || arg === "--version") {
      flags.version = true;
    } else if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("-")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else if (arg.startsWith("-") && arg.length === 2) {
      const shortMap: Record<string, string> = { c: "config", o: "out", u: "url" };
      const key = shortMap[arg[1]!] ?? arg[1]!;
      const next = argv[i + 1];
      if (next && !next.startsWith("-")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(arg);
    }
    i++;
  }
  return { command: positional[0], positional: positional.slice(1), flags };
}

async function main(): Promise<void> {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));

  if (flags.version) {
    console.log(VERSION);
    return;
  }
  if (!command || flags.help) {
    printHelp();
    return;
  }

  if (command === "init") {
    const targetDir = positional[0] ?? ".";
    const appName = typeof flags.name === "string" ? flags.name : "PulseNote";
    const configPath = await scaffoldProject(targetDir, appName);
    console.log(`✓ Scaffolded store-shots project at ${configPath}`);
    console.log("  Next: run 'store-shots capture' or drop PNGs into screens/, then 'store-shots build && store-shots qa'");
    return;
  }

  const configPath = typeof flags.config === "string" ? flags.config : "store-shots.config.json";
  const loaded = await loadConfig(configPath);
  const locales =
    typeof flags.locale === "string"
      ? flags.locale.split(",").map((s) => s.trim()).filter(Boolean)
      : undefined;
  const targets =
    typeof flags.target === "string"
      ? (flags.target.split(",").map((s) => s.trim()).filter(Boolean) as StoreTargetId[])
      : undefined;
  const overrideTheme = typeof flags.theme === "string" ? (flags.theme as ThemeId) : undefined;
  const outOverride = typeof flags.out === "string" ? flags.out : undefined;

  if (command === "capture") {
    const captured = await captureAppScreens({
      config: loaded.config,
      projectDir: loaded.projectDir,
      baseUrl: typeof flags.url === "string" ? flags.url : undefined,
      targetId: targets?.[0]
    });
    console.log(`✓ Captured ${captured.length} live app screen(s):`);
    for (const item of captured) {
      console.log(`  - ${item.slideId} (${item.width}x${item.height}) -> ${path.relative(process.cwd(), item.outputPath)}`);
    }
    return;
  }

  if (command === "build") {
    const built = await buildProject({
      config: loaded.config,
      projectDir: loaded.projectDir,
      outputDir: outOverride,
      locales,
      targets,
      overrideTheme
    });
    console.log(`✓ Built editable HTML studio with ${built.slides.length} slide(s)`);
    console.log(`  Workbench: ${built.indexHtmlPath}`);
    console.log(`  Tokens CSS: ${built.tokensCssPath}`);
    return;
  }

  if (command === "export") {
    const built = await buildProject({
      config: loaded.config,
      projectDir: loaded.projectDir,
      outputDir: outOverride,
      locales,
      targets,
      overrideTheme
    });
    const scale = typeof flags.scale === "string" ? Number(flags.scale) : 1;
    const exported = await exportSlidesToPng({
      slides: built.slides,
      outputDir: built.outputDir,
      scale: Number.isFinite(scale) && scale > 0 ? scale : 1
    });
    console.log(`✓ Exported ${exported.length} PNG screenshot(s) to ${path.join(built.outputDir, "exports")}`);
    return;
  }

  if (command === "qa") {
    const built = await buildProject({
      config: loaded.config,
      projectDir: loaded.projectDir,
      outputDir: outOverride,
      locales,
      targets,
      overrideTheme
    });
    const { report, reportJsonPath } = await runVisualQa({
      config: loaded.config,
      configPath: loaded.configPath,
      slides: built.slides,
      outputDir: built.outputDir
    });
    console.log(formatQaTable(report));
    console.log(`  JSON Report: ${reportJsonPath}`);
    if (report.failed > 0) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === "storyboard") {
    const sbLocale = locales?.[0] ?? loaded.config.defaultLocale ?? loaded.config.locales[0] ?? "en";
    const result = await generateStoryboard({
      config: loaded.config,
      projectDir: loaded.projectDir,
      locale: sbLocale,
      outputDir: outOverride
    });
    console.log(`✓ Generated ${result.beats.length}-beat storyboard (${result.totalDurationSec}s, locale: ${result.locale})`);
    console.log(`  HTML: ${result.htmlPath}`);
    console.log(`  JSON: ${result.jsonPath}`);
    return;
  }

  console.error(`Unknown command '${command}'. Run 'store-shots --help' for usage.`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(`store-shots error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
