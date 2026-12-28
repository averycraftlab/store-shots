import { describe, it, expect } from "vitest";
import { getLocaleTypography, resolveLocalizedText } from "../src/locale.js";

describe("multilingual typography engine", () => {
  it("provides CJK font stacks and line-height tuning for zh-Hans and ja", () => {
    const zh = getLocaleTypography("zh-Hans");
    expect(zh.fontSans).toContain("Noto Sans CJK SC");
    expect(zh.headlineLineHeight).toBeGreaterThan(1.1);
    expect(zh.dir).toBe("ltr");

    const ja = getLocaleTypography("ja");
    expect(ja.fontSans).toContain("Noto Sans CJK JP");
    expect(ja.wordBreak).toBe("keep-all");
  });

  it("supports RTL for Arabic and German compound-word scaling", () => {
    const ar = getLocaleTypography("ar");
    expect(ar.dir).toBe("rtl");
    expect(ar.fontSans).toContain("Noto Sans Arabic");

    const de = getLocaleTypography("de");
    expect(de.headlineScale).toBeLessThan(1.0);
    expect(de.wordBreak).toBe("break-word");
  });

  it("flags missing locale translations while falling back gracefully", () => {
    const copy = { en: "Hello", "zh-Hans": "你好" };
    expect(resolveLocalizedText(copy, "zh-Hans")).toEqual({ text: "你好", missing: false });
    expect(resolveLocalizedText(copy, "ja", "en")).toEqual({ text: "Hello", missing: true });
  });
});
