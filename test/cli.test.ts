import { describe, it, expect } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, access, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const execFileAsync = promisify(execFile);
const cliBin = path.resolve("dist/cli.js");

describe("store-shots CLI end-to-end", () => {
  it("prints help and version", async () => {
    const { stdout } = await execFileAsync("node", [cliBin, "--help"]);
    expect(stdout).toContain("store-shots v0.1.0");
    expect(stdout).toContain("storyboard");
  });

  it("scaffolds a project with 'init' and runs 'build' and 'storyboard'", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "store-shots-cli-"));
    try {
      await execFileAsync("node", [cliBin, "init", tmpDir, "--name", "CliDemo"]);
      const cfgPath = path.join(tmpDir, "store-shots.config.json");
      await access(cfgPath);

      const buildOut = await execFileAsync("node", [cliBin, "build", "-c", cfgPath, "--locale", "en"]);
      expect(buildOut.stdout).toContain("Built editable HTML studio");

      const sbOut = await execFileAsync("node", [cliBin, "storyboard", "-c", cfgPath, "--locale", "en"]);
      expect(sbOut.stdout).toContain("Generated 1-beat storyboard");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
