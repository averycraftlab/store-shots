import { mkdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { BuiltSlideEntry } from "./builder.js";
import { getStoreTarget } from "./presets.js";
import { launchBrowser } from "./browser.js";

export interface ExportedPng {
  slideId: string;
  locale: string;
  target: string;
  pngPath: string;
  width: number;
  height: number;
}

export async function exportSlidesToPng(params: {
  slides: BuiltSlideEntry[];
  outputDir: string;
  scale?: number;
}): Promise<ExportedPng[]> {
  const scale = params.scale ?? 1;
  const exportRoot = path.join(params.outputDir, "exports");
  await mkdir(exportRoot, { recursive: true });

  const browser = await launchBrowser();
  const results: ExportedPng[] = [];

  try {
    const context = await browser.newContext({
      deviceScaleFactor: scale
    });
    const page = await context.newPage();

    for (const entry of params.slides) {
      const target = getStoreTarget(entry.target);
      await page.setViewportSize({ width: target.width, height: target.height });
      await page.goto(pathToFileURL(entry.htmlPath).toString(), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      const destDir = path.join(exportRoot, entry.target, entry.locale);
      await mkdir(destDir, { recursive: true });
      const pngPath = path.join(destDir, `${entry.slideId}.png`);

      await page.screenshot({
        path: pngPath,
        type: "png",
        clip: { x: 0, y: 0, width: target.width, height: target.height }
      });

      results.push({
        slideId: entry.slideId,
        locale: entry.locale,
        target: entry.target,
        pngPath,
        width: Math.round(target.width * scale),
        height: Math.round(target.height * scale)
      });
    }
  } finally {
    await browser.close();
  }

  return results;
}
