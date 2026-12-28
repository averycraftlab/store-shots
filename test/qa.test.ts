import { describe, it, expect } from "vitest";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "../src/config.js";
import { buildProject } from "../src/builder.js";
import { runVisualQa } from "../src/qa.js";

describe("Playwright Visual QA engine (real Chromium)", () => {
  it("passes cleanly on the PulseNote demo project", async () => {
    const loaded = await loadConfig(path.resolve("demo/store-shots.config.json"));
    const built = await buildProject({
      config: loaded.config,
      projectDir: loaded.projectDir,
      locales: ["en", "zh-Hans"],
      targets: ["app-store-6.9"]
    });
    const { report } = await runVisualQa({
      config: loaded.config,
      configPath: loaded.configPath,
      slides: built.slides.slice(0, 2),
      outputDir: built.outputDir
    });
    expect(report.failed).toBe(0);
    expect(report.overallStatus).toBe("pass");
  }, 30000);

  it("catches low WCAG contrast, missing locale, missing image, and Dynamic Island overlap", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "store-shots-qa-fail-"));
    try {
      const badHtmlPath = path.join(tmpDir, "bad-slide.html");
      const badHtml = `<!doctype html>
<html>
<head><style>
  body { margin:0; width:1320px; height:2868px; background:#1E293B; }
  .canvas { position:relative; width:1320px; height:2868px; }
  .bad-head { position:absolute; top:10px; left:10px; font-size:48px; color:#334155; }
  .island { position:absolute; top:500px; left:536px; width:248px; height:70px; background:#000; }
  .overlap { position:absolute; top:510px; left:550px; font-size:28px; color:#FFFFFF; }
</style></head>
<body>
  <main class="canvas" data-qa-canvas="true" data-qa-bg="#1E293B" data-qa-missing-locales="headline">
    <h1 class="bad-head" data-qa-text="headline" data-qa-bg="#1E293B">Too dark and too close to edge</h1>
    <div class="island" data-qa-dynamic-island="true"></div>
    <div class="overlap" data-qa-text="badge" data-qa-bg="#1E293B">Overlaps Island</div>
    <img src="does-not-exist.png" alt="missing" />
  </main>
</body>
</html>`;
      await writeFile(badHtmlPath, badHtml, "utf8");
      const cfgPath = path.join(tmpDir, "store-shots.config.json");
      const config = {
        appName: "BadFixture",
        theme: "obsidian-glow" as const,
        locales: ["ja"],
        targets: ["app-store-6.9" as const],
        slides: [{ id: "bad", screen: "does-not-exist.png", headline: "Test" }]
      };
      const outDir = path.join(tmpDir, "out");
      await mkdir(outDir, { recursive: true });

      const { report } = await runVisualQa({
        config,
        configPath: cfgPath,
        slides: [
          {
            slideId: "bad",
            locale: "ja",
            target: "app-store-6.9",
            theme: "obsidian-glow",
            htmlPath: badHtmlPath,
            missingLocaleKeys: ["headline"]
          }
        ],
        outputDir: outDir
      });

      expect(report.overallStatus).toBe("fail");
      expect(report.failed).toBe(1);
      const codes = report.slides[0]!.checks.filter((c) => c.severity === "fail").map((c) => c.code);
      expect(codes).toContain("WCAG_CONTRAST");
      expect(codes).toContain("SAFE_AREA");
      expect(codes).toContain("DYNAMIC_ISLAND");
      expect(codes).toContain("MISSING_LOCALE");
      expect(codes).toContain("MISSING_IMAGE");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  }, 30000);
});
