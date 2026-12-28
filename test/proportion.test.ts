import { describe, it, expect } from "vitest";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "../src/config.js";
import { buildProject } from "../src/builder.js";
import { runVisualQa } from "../src/qa.js";

describe("device hardware proportions", () => {
  it("locks phone frames to real hardware aspect ratios and passes DEVICE_PROPORTION", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "store-shots-proportion-"));
    try {
      await cp(path.resolve("demo"), tmpDir, { recursive: true });
      const loaded = await loadConfig(path.join(tmpDir, "store-shots.config.json"));
      const built = await buildProject({
        config: loaded.config,
        projectDir: loaded.projectDir,
        locales: ["en"],
        targets: ["app-store-6.9", "google-play-phone"]
      });
      const iphone = built.slides.find((s) => s.target === "app-store-6.9")!;
      const pixel = built.slides.find((s) => s.target === "google-play-phone")!;
      const iphoneHtml = await readFile(iphone.htmlPath, "utf8");
      const pixelHtml = await readFile(pixel.htmlPath, "utf8");
      expect(iphoneHtml).toContain("aspect-ratio: 776 / 1630");
      expect(iphoneHtml).toMatch(/class="device-frame device-iphone[^"]*" data-qa-device="iphone-16-pro" style="width: \d+px;"/);
      expect(pixelHtml).toContain("aspect-ratio: 720 / 1528");

      const { report } = await runVisualQa({
        config: loaded.config,
        configPath: loaded.configPath,
        slides: built.slides,
        outputDir: built.outputDir
      });
      const proportion = report.slides.flatMap((s) => s.checks.filter((c) => c.code === "DEVICE_PROPORTION"));
      expect(proportion.length).toBe(built.slides.length);
      expect(proportion.every((c) => c.severity === "pass")).toBe(true);
      for (const c of proportion) {
        const ratio = Number(c.measured);
        expect(ratio).toBeGreaterThanOrEqual(1.95);
        expect(ratio).toBeLessThanOrEqual(2.25);
      }
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  }, 90000);
});
