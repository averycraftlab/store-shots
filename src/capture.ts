import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { StoreShotsConfig, StoreTargetId } from "./types.js";
import { getStoreTarget } from "./presets.js";
import { launchBrowser } from "./browser.js";

export interface CapturedScreen {
  slideId: string;
  url: string;
  outputPath: string;
  width: number;
  height: number;
}

export async function captureAppScreens(params: {
  config: StoreShotsConfig;
  projectDir: string;
  baseUrl?: string;
  targetId?: StoreTargetId;
}): Promise<CapturedScreen[]> {
  const { config, projectDir } = params;
  const baseUrl = params.baseUrl ?? config.capture?.baseUrl;
  if (!baseUrl) {
    throw new Error("Capture requires 'capture.baseUrl' in config or --url flag.");
  }

  const target = getStoreTarget(params.targetId ?? config.targets[0] ?? "app-store-6.9");
  const viewport = target.captureViewport;
  const dpr = config.capture?.deviceScaleFactor ?? viewport.deviceScaleFactor;
  const waitMs = config.capture?.waitMs ?? 250;

  const browser = await launchBrowser();
  const captured: CapturedScreen[] = [];

  try {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: dpr,
      colorScheme: config.capture?.colorScheme ?? "dark"
    });
    const page = await context.newPage();

    for (const slide of config.slides) {
      const route = slide.route ?? `/?screen=${encodeURIComponent(slide.id)}`;
      const url = new URL(route, baseUrl).toString();
      const outputPath = path.resolve(projectDir, slide.screen);
      await mkdir(path.dirname(outputPath), { recursive: true });

      await page.goto(url, { waitUntil: "networkidle" });
      if (slide.waitForSelector) {
        await page.waitForSelector(slide.waitForSelector, { timeout: 10000 });
      }
      await page.evaluate(() => document.fonts.ready);
      if (waitMs > 0) {
        await page.waitForTimeout(waitMs);
      }

      await page.screenshot({
        path: outputPath,
        type: "png"
      });

      captured.push({
        slideId: slide.id,
        url,
        outputPath,
        width: viewport.width * dpr,
        height: viewport.height * dpr
      });
    }
  } finally {
    await browser.close();
  }

  return captured;
}
