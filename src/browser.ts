import { access, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium, type Browser } from "playwright-core";

const CANDIDATE_PATHS = [
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter((p): p is string => Boolean(p));

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function findPlaywrightCachedChromium(): Promise<string | undefined> {
  const cacheRoots = [
    path.join(os.homedir(), ".cache", "ms-playwright"),
    path.join(os.homedir(), "Library", "Caches", "ms-playwright")
  ];
  for (const root of cacheRoots) {
    try {
      const entries = await readdir(root);
      const chromDir = entries.find((e) => e.startsWith("chromium-"));
      if (!chromDir) continue;
      const candidates = [
        path.join(root, chromDir, "chrome-linux", "chrome"),
        path.join(root, chromDir, "chrome-linux64", "chrome"),
        path.join(root, chromDir, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium")
      ];
      for (const c of candidates) {
        if (await exists(c)) return c;
      }
    } catch {
      // ignore missing cache directory
    }
  }
  return undefined;
}

export async function resolveChromiumPath(): Promise<string | undefined> {
  for (const candidate of CANDIDATE_PATHS) {
    if (await exists(candidate)) return candidate;
  }
  return findPlaywrightCachedChromium();
}

export async function launchBrowser(): Promise<Browser> {
  const executablePath = await resolveChromiumPath();
  return chromium.launch({
    headless: true,
    executablePath,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--font-render-hinting=none"
    ]
  });
}
