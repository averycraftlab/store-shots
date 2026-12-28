import { describe, it, expect } from "vitest";
import { validateConfig, createStarterConfig } from "../src/config.js";

describe("config schema & validation", () => {
  it("validates starter config with sensible defaults", () => {
    const starter = createStarterConfig("PulseNote");
    const validated = validateConfig(starter);
    expect(validated.appName).toBe("PulseNote");
    expect(validated.theme).toBe("obsidian-glow");
    expect(validated.locales).toContain("zh-Hans");
    expect(validated.qa?.minContrastNormal).toBe(4.5);
  });

  it("rejects unknown themes and targets", () => {
    expect(() =>
      validateConfig({
        appName: "BadApp",
        theme: "neon-vomit",
        slides: [{ id: "01", screen: "a.png", headline: "Hi" }]
      })
    ).toThrow(/Invalid theme/);

    expect(() =>
      validateConfig({
        appName: "BadApp",
        theme: "editorial-light",
        targets: ["nokia-3310"],
        slides: [{ id: "01", screen: "a.png", headline: "Hi" }]
      })
    ).toThrow(/Invalid store target/);
  });

  it("rejects missing appName or empty slides", () => {
    expect(() => validateConfig({ slides: [] })).toThrow(/appName/);
    expect(() => validateConfig({ appName: "Empty", slides: [] })).toThrow(/slides/);
  });
});
