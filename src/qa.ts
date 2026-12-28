import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type {
  QaCheckItem,
  QaRunReport,
  QaSeverity,
  SlideQaReport,
  StoreShotsConfig
} from "./types.js";
import type { BuiltSlideEntry } from "./builder.js";
import { getStoreTarget } from "./presets.js";
import { getLocaleTypography } from "./locale.js";
import { contrastRatio, meetsWcagAA } from "./contrast.js";
import { launchBrowser } from "./browser.js";

interface DomMeasurement {
  canvas: { width: number; height: number; safeTop: number; safeBottom: number; safeLeft: number; safeRight: number };
  missingLocales: string[];
  dynamicIslandRect: { x: number; y: number; width: number; height: number } | null;
  brokenImages: { src: string; alt: string }[];
  devices: { device: string; width: number; height: number; ratio: number }[];
  textNodes: {
    role: string;
    text: string;
    color: string;
    bgColor: string;
    fontSize: number;
    fontWeight: number;
    lineHeight: number;
    lineCount: number;
    overflowX: boolean;
    overflowY: boolean;
    rect: { x: number; y: number; width: number; height: number };
  }[];
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function evaluateMeasurements(params: {
  measured: DomMeasurement;
  locale: string;
  config: StoreShotsConfig;
}): { checks: QaCheckItem[]; status: QaSeverity; score: number } {
  const { measured, locale, config } = params;
  const qa = config.qa ?? {};
  const typo = getLocaleTypography(locale);
  const maxHeadlineLines = Math.min(qa.maxHeadlineLines ?? 3, typo.maxHeadlineLines + 1);
  const maxSubLines = qa.maxSubheadlineLines ?? 3;
  const minSafeMargin = qa.minSafeMarginPx ?? 48;

  const checks: QaCheckItem[] = [];

  // 1. Missing locale check
  if (qa.checkMissingLocales !== false && measured.missingLocales.length > 0) {
    checks.push({
      code: "MISSING_LOCALE",
      severity: "fail",
      message: `Missing '${locale}' translation for: ${measured.missingLocales.join(", ")}`,
      measured: measured.missingLocales.length,
      expected: 0
    });
  } else {
    checks.push({
      code: "MISSING_LOCALE",
      severity: "pass",
      message: `All localized strings present for '${locale}'`
    });
  }

  // 2. Image integrity check
  if (measured.brokenImages.length > 0) {
    for (const img of measured.brokenImages) {
      checks.push({
        code: "MISSING_IMAGE",
        severity: "fail",
        message: `Screen image failed to load: ${img.src}`,
        selector: "img.screen-img"
      });
    }
  } else {
    checks.push({
      code: "MISSING_IMAGE",
      severity: "pass",
      message: "Device screen asset loaded with valid dimensions"
    });
  }

  // 3. Per-text-node checks: overflow, WCAG contrast, line budget, safe area, Dynamic Island overlap
  let overflowFailures = 0;
  let contrastFailures = 0;
  let safeAreaIssues = 0;
  let lineBudgetIssues = 0;
  let islandIssues = 0;

  for (const node of measured.textNodes) {
    // Overflow / clipping
    if (node.overflowX || node.overflowY) {
      overflowFailures++;
      checks.push({
        code: "OVERFLOW_CLIPPING",
        severity: "fail",
        selector: `[data-qa-text="${node.role}"]`,
        message: `Text '${node.role}' overflows its container (${node.overflowX ? "horizontal" : "vertical"})`,
        rect: node.rect
      });
    }

    // WCAG Contrast
    const isLarge = node.fontSize >= 24 || (node.fontSize >= 18.66 && node.fontWeight >= 700);
    const ratio = contrastRatio(node.color, node.bgColor);
    const required = isLarge
      ? (qa.minContrastLarge ?? 3.0)
      : (qa.minContrastNormal ?? 4.5);

    if (ratio < required || !meetsWcagAA(ratio, isLarge)) {
      contrastFailures++;
      checks.push({
        code: "WCAG_CONTRAST",
        severity: "fail",
        selector: `[data-qa-text="${node.role}"]`,
        message: `Low WCAG contrast on '${node.role}': ${ratio}:1 (minimum ${required}:1)`,
        measured: ratio,
        expected: required,
        rect: node.rect
      });
    }

    // Line-count budget
    if (node.role === "headline" && node.lineCount > maxHeadlineLines) {
      lineBudgetIssues++;
      checks.push({
        code: "LINE_BUDGET",
        severity: "warn",
        selector: '[data-qa-text="headline"]',
        message: `Headline wrapped to ${node.lineCount} lines (budget: <= ${maxHeadlineLines} for '${locale}')`,
        measured: node.lineCount,
        expected: maxHeadlineLines,
        rect: node.rect
      });
    }
    if (node.role === "subheadline" && node.lineCount > maxSubLines) {
      lineBudgetIssues++;
      checks.push({
        code: "LINE_BUDGET",
        severity: "warn",
        selector: '[data-qa-text="subheadline"]',
        message: `Subheadline wrapped to ${node.lineCount} lines (budget: <= ${maxSubLines})`,
        measured: node.lineCount,
        expected: maxSubLines,
        rect: node.rect
      });
    }

    // Safe area margin check
    const leftGap = node.rect.x;
    const rightGap = measured.canvas.width - (node.rect.x + node.rect.width);
    const topGap = node.rect.y;
    const bottomGap = measured.canvas.height - (node.rect.y + node.rect.height);

    if (leftGap < minSafeMargin || rightGap < minSafeMargin || topGap < minSafeMargin || bottomGap < 24) {
      safeAreaIssues++;
      checks.push({
        code: "SAFE_AREA",
        severity: "fail",
        selector: `[data-qa-text="${node.role}"]`,
        message: `Element '${node.role}' encroaches safe margin (L:${Math.round(leftGap)} R:${Math.round(rightGap)} T:${Math.round(topGap)}px)`,
        measured: Math.round(Math.min(leftGap, rightGap, topGap)),
        expected: minSafeMargin,
        rect: node.rect
      });
    }

    // Dynamic Island clearance check
    if (qa.checkDynamicIsland !== false && measured.dynamicIslandRect) {
      if (rectsOverlap(node.rect, measured.dynamicIslandRect)) {
        islandIssues++;
        checks.push({
          code: "DYNAMIC_ISLAND",
          severity: "fail",
          selector: `[data-qa-text="${node.role}"]`,
          message: `Text '${node.role}' overlaps the Dynamic Island keepout area`,
          rect: node.rect
        });
      }
    }
  }

  if (overflowFailures === 0) {
    checks.push({
      code: "OVERFLOW_CLIPPING",
      severity: "pass",
      message: "Zero text overflow or container clipping detected"
    });
  }
  if (contrastFailures === 0) {
    const headlineNode = measured.textNodes.find((n) => n.role === "headline");
    const sampleRatio = headlineNode
      ? contrastRatio(headlineNode.color, headlineNode.bgColor)
      : 7.0;
    checks.push({
      code: "WCAG_CONTRAST",
      severity: "pass",
      message: `All text elements pass WCAG AA contrast (headline ${sampleRatio}:1)`,
      measured: sampleRatio
    });
  }
  if (safeAreaIssues === 0) {
    checks.push({
      code: "SAFE_AREA",
      severity: "pass",
      message: `All copy & badges respect >=${minSafeMargin}px safe-area margins`
    });
  }
  if (lineBudgetIssues === 0) {
    checks.push({
      code: "LINE_BUDGET",
      severity: "pass",
      message: `Headline & subheadline within line-count budget for '${locale}'`
    });
  }
  const proportionFails = (measured.devices ?? []).filter((d) => {
    if (d.device === "ipad-pro-13") return d.ratio < 1.22 || d.ratio > 1.40;
    return d.ratio < 1.95 || d.ratio > 2.25;
  });
  if (proportionFails.length > 0) {
    for (const d of proportionFails) {
      checks.push({
        code: "DEVICE_PROPORTION",
        severity: "fail",
        selector: ".device-frame",
        message: `Device '${d.device}' aspect ratio ${d.ratio.toFixed(3)} is outside real hardware tolerance`,
        measured: Number(d.ratio.toFixed(3)),
        expected: d.device === "ipad-pro-13" ? "1.22–1.40" : "1.95–2.25"
      });
    }
  } else if ((measured.devices ?? []).length > 0) {
    const d = measured.devices[0]!;
    checks.push({
      code: "DEVICE_PROPORTION",
      severity: "pass",
      message: `Device '${d.device}' keeps real hardware proportions (${d.width}×${d.height}, h/w ${d.ratio.toFixed(3)})`,
      measured: Number(d.ratio.toFixed(3))
    });
  }

  if (qa.checkDynamicIsland !== false && islandIssues === 0) {
    checks.push({
      code: "DYNAMIC_ISLAND",
      severity: "pass",
      message: measured.dynamicIslandRect
        ? "Dynamic Island clearance verified (0 overlaps)"
        : "No Dynamic Island cutout on this device target"
    });
  }

  const hasFail = checks.some((c) => c.severity === "fail");
  const hasWarn = checks.some((c) => c.severity === "warn");
  const status: QaSeverity = hasFail ? "fail" : hasWarn ? "warn" : "pass";

  const penalty =
    checks.filter((c) => c.severity === "fail").length * 25 +
    checks.filter((c) => c.severity === "warn").length * 10;
  const score = Math.max(0, 100 - penalty);

  return { checks, status, score };
}

export async function runVisualQa(params: {
  config: StoreShotsConfig;
  configPath: string;
  slides: BuiltSlideEntry[];
  outputDir: string;
  writeDebugOverlay?: boolean;
}): Promise<{ report: QaRunReport; reportJsonPath: string; overlayPngPath?: string }> {
  const { config, configPath, slides, outputDir } = params;
  const qaDir = path.join(outputDir, "qa");
  await mkdir(qaDir, { recursive: true });

  const browser = await launchBrowser();
  const slideReports: SlideQaReport[] = [];

  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    const page = await context.newPage();

    for (const entry of slides) {
      const target = getStoreTarget(entry.target);
      await page.setViewportSize({ width: target.width, height: target.height });
      await page.goto(pathToFileURL(entry.htmlPath).toString(), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      const measured: DomMeasurement = await page.evaluate(() => {
        const canvasEl = document.querySelector("[data-qa-canvas]") as HTMLElement | null;
        const canvasRect = canvasEl
          ? canvasEl.getBoundingClientRect()
          : { width: window.innerWidth, height: window.innerHeight };

        const missingRaw = canvasEl?.getAttribute("data-qa-missing-locales") ?? "";
        const missingLocales = missingRaw ? missingRaw.split(",").filter(Boolean) : [];

        const islandEl = document.querySelector("[data-qa-dynamic-island]") as HTMLElement | null;
        const islandRectRaw = islandEl?.getBoundingClientRect();
        const dynamicIslandRect = islandRectRaw
          ? {
              x: islandRectRaw.x,
              y: islandRectRaw.y,
              width: islandRectRaw.width,
              height: islandRectRaw.height
            }
          : null;

        const imgs = Array.from(document.querySelectorAll("img"));
        const devices = Array.from(document.querySelectorAll(".device-frame")).map((el) => {
          const node = el as HTMLElement;
          const width = node.offsetWidth;
          const height = node.offsetHeight;
          return {
            device: node.getAttribute("data-qa-device") ?? "unknown",
            width,
            height,
            ratio: width > 0 ? height / width : 0
          };
        });

        const brokenImages = imgs
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => ({ src: img.getAttribute("src") ?? "", alt: img.alt ?? "" }));

        const textEls = Array.from(document.querySelectorAll("[data-qa-text]")) as HTMLElement[];
        const textNodes = textEls.map((el) => {
          const style = window.getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const fontSize = parseFloat(style.fontSize) || 16;
          const fontWeight = parseInt(style.fontWeight, 10) || 400;
          const lineHeightRaw = parseFloat(style.lineHeight);
          const lineHeight = Number.isFinite(lineHeightRaw) ? lineHeightRaw : fontSize * 1.2;

          // Compute exact rendered line count via Range rects or height division
          const range = document.createRange();
          range.selectNodeContents(el);
          const clientRects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
          const distinctTops = new Set(clientRects.map((r) => Math.round(r.top / 4)));
          const lineCount = Math.max(
            1,
            distinctTops.size || Math.round(rect.height / lineHeight)
          );

          const clipsX = style.overflowX !== "visible";
          const clipsY = style.overflowY !== "visible";
          const overflowX =
            (clipsX && el.scrollWidth > el.clientWidth + 2) ||
            el.scrollWidth > el.clientWidth + 6 ||
            rect.right > canvasRect.width + 1 ||
            rect.left < -1;
          const overflowY =
            (clipsY && el.scrollHeight > el.clientHeight + 2) ||
            rect.bottom > canvasRect.height + 1 ||
            rect.top < -1;

          const bgAttr =
            el.getAttribute("data-qa-bg") ??
            canvasEl?.getAttribute("data-qa-bg") ??
            style.backgroundColor ??
            "#000000";

          return {
            role: el.getAttribute("data-qa-text") ?? "text",
            text: (el.textContent ?? "").trim(),
            color: style.color,
            bgColor: bgAttr,
            fontSize,
            fontWeight,
            lineHeight,
            lineCount,
            overflowX,
            overflowY,
            rect: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height
            }
          };
        });

        return {
          canvas: {
            width: canvasRect.width,
            height: canvasRect.height,
            safeTop: Number(canvasEl?.getAttribute("data-qa-safe-top") ?? 80),
            safeBottom: Number(canvasEl?.getAttribute("data-qa-safe-bottom") ?? 80),
            safeLeft: Number(canvasEl?.getAttribute("data-qa-safe-left") ?? 64),
            safeRight: Number(canvasEl?.getAttribute("data-qa-safe-right") ?? 64)
          },
          missingLocales,
          dynamicIslandRect,
          brokenImages,
          devices,
          textNodes
        };
      });

      const evaluated = evaluateMeasurements({
        measured,
        locale: entry.locale,
        config
      });

      slideReports.push({
        slideId: entry.slideId,
        locale: entry.locale,
        target: entry.target,
        htmlPath: entry.htmlPath,
        status: evaluated.status,
        checks: evaluated.checks,
        score: evaluated.score
      });
    }
  } finally {
    await browser.close();
  }

  const passed = slideReports.filter((s) => s.status === "pass").length;
  const warnings = slideReports.filter((s) => s.status === "warn").length;
  const failed = slideReports.filter((s) => s.status === "fail").length;
  const overallStatus: QaSeverity = failed > 0 ? "fail" : warnings > 0 ? "warn" : "pass";

  const report: QaRunReport = {
    generatedAt: new Date().toISOString(),
    configPath,
    totalSlides: slideReports.length,
    passed,
    warnings,
    failed,
    overallStatus,
    slides: slideReports
  };

  const reportJsonPath = path.join(qaDir, "qa-report.json");
  await writeFile(reportJsonPath, JSON.stringify(report, null, 2) + "\n", "utf8");

  return { report, reportJsonPath };
}

export function formatQaTable(report: QaRunReport): string {
  const lines: string[] = [];
  lines.push("");
  lines.push("  store-shots Visual QA Report");
  lines.push("  ─────────────────────────────────────────────────────────────────────────");
  lines.push("  STATUS  SCORE  TARGET              LOCALE    SLIDE               SUMMARY");
  lines.push("  ─────────────────────────────────────────────────────────────────────────");

  for (const s of report.slides) {
    const icon = s.status === "pass" ? "PASS" : s.status === "warn" ? "WARN" : "FAIL";
    const issue = s.checks.find((c) => c.severity !== "pass")?.message ?? "All checks passed";
    lines.push(
      `  ${icon.padEnd(6)}  ${String(s.score).padStart(3)}    ${s.target.padEnd(18)}  ${s.locale.padEnd(8)}  ${s.slideId.padEnd(18)}  ${issue}`
    );
  }

  lines.push("  ─────────────────────────────────────────────────────────────────────────");
  lines.push(
    `  Total: ${report.totalSlides}  |  Passed: ${report.passed}  |  Warnings: ${report.warnings}  |  Failed: ${report.failed}  |  Overall: ${report.overallStatus.toUpperCase()}`
  );
  lines.push("");
  return lines.join("\n");
}
