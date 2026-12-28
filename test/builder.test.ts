import { describe, it, expect } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildProject } from "../src/builder.js";
import { generateStoryboard } from "../src/storyboard.js";
import { createStarterConfig } from "../src/config.js";

describe("HTML/CSS builder & storyboard generator", () => {
  it("builds editable HTML slides, tokens.css, and workbench index.html", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "store-shots-build-"));
    try {
      const cfg = createStarterConfig("TestApp");
      cfg.locales = ["en", "zh-Hans"];
      cfg.targets = ["app-store-6.9", "google-play-phone"];

      const res = await buildProject({ config: cfg, projectDir: tmpDir });
      expect(res.slides.length).toBe(4);

      const tokens = await readFile(res.tokensCssPath, "utf8");
      expect(tokens).toContain("--studio-radius-pill");

      const firstHtml = await readFile(res.slides[0]!.htmlPath, "utf8");
      expect(firstHtml).toContain('data-qa-canvas="true"');
      expect(firstHtml).toContain("dynamic-island");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("generates storyboard HTML and structured JSON script", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "store-shots-sb-"));
    try {
      const cfg = createStarterConfig("TestApp");
      const sb = await generateStoryboard({ config: cfg, projectDir: tmpDir, locale: "en" });
      expect(sb.beats.length).toBe(1);
      expect(sb.totalDurationSec).toBeGreaterThan(0);

      const json = JSON.parse(await readFile(sb.jsonPath, "utf8"));
      expect(json.appName).toBe("TestApp");
      const html = await readFile(sb.htmlPath, "utf8");
      expect(html).toContain("BEAT 01");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
