import { describe, it, expect } from "vitest";
import { parseCssColor, contrastRatio, meetsWcagAA, meetsWcagAAA } from "../src/contrast.js";

describe("WCAG 2.1 contrast & color parsing", () => {
  it("parses hex, rgb, and rgba CSS colors", () => {
    expect(parseCssColor("#ffffff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor("#000")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseCssColor("rgb(15, 23, 42)")).toEqual({ r: 15, g: 23, b: 42, a: 1 });
    expect(parseCssColor("rgba(255, 255, 255, 0.5)")).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
  });

  it("computes accurate WCAG contrast ratios", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBe(21);
    expect(contrastRatio("#F8FAFC", "#090B10")).toBeGreaterThan(18);
    expect(contrastRatio("#475569", "#1E293B")).toBeLessThan(2.5);
  });

  it("evaluates WCAG AA & AAA thresholds for normal and large text", () => {
    expect(meetsWcagAA(4.6, false)).toBe(true);
    expect(meetsWcagAA(3.5, false)).toBe(false);
    expect(meetsWcagAA(3.5, true)).toBe(true);
    expect(meetsWcagAAA(7.2, false)).toBe(true);
  });
});
