// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  BUDGET_KB,
  parseFirstLoadJs,
} from "../scripts/check-first-load-budget.mjs";

const SCRIPT_PATH = fileURLToPath(
  new URL("../scripts/check-first-load-budget.mjs", import.meta.url)
);

const UNDER_BUDGET_LOG = `
Route (app)                                 Size  First Load JS
┌ ƒ /                                    7.11 kB         144 kB
├ ƒ /_not-found                            133 B         103 kB
+ First Load JS shared by all             103 kB
`;

const OVER_BUDGET_LOG = `
Route (app)                                 Size  First Load JS
┌ ƒ /                                    9.02 kB         171 kB
├ ƒ /_not-found                            133 B         103 kB
+ First Load JS shared by all             103 kB
`;

const NO_ROUTE_TABLE_LOG = `
   ▲ Next.js 15.5.29
   Creating an optimized production build ...
Failed to compile.
`;

const FAILED_BUILD_LOG = `
   ▲ Next.js 15.5.29
   Creating an optimized production build ...
> Build error occurred
[Error: Failed to fetch Geist from Google Fonts.]
    at src/app/layout.tsx:12:15
      Error: connect ETIMEDOUT 142.250.218.106:443
Failed to compile.
`;

const NO_TABLE_NO_FAILURE_LOG = `
   ▲ Next.js 15.5.29
   Creating an optimized production build ...
`;

const NOT_FOUND_ONLY_LOG = `
Route (app)                                 Size  First Load JS
├ ƒ /_not-found                            133 B         103 kB
+ First Load JS shared by all             103 kB
`;

type ScriptResult = {
  code: number | null;
  stdout: string;
  stderr: string;
};

function runScript(args: string[]): ScriptResult {
  try {
    const stdout = execFileSync("node", [SCRIPT_PATH, ...args], {
      encoding: "utf8",
    });
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    const execError = error as {
      status: number | null;
      stdout?: unknown;
      stderr?: unknown;
    };
    return {
      code: execError.status,
      stdout: execError.stdout?.toString() ?? "",
      stderr: execError.stderr?.toString() ?? "",
    };
  }
}

function withLogFile(
  contents: string,
  run: (logPath: string) => ScriptResult
): ScriptResult {
  const dir = mkdtempSync(join(tmpdir(), "budget-test-"));
  try {
    const logPath = join(dir, "next-build.log");
    writeFileSync(logPath, contents);
    return run(logPath);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("parseFirstLoadJs", () => {
  it("extracts the First Load JS of route /", () => {
    expect(parseFirstLoadJs(UNDER_BUDGET_LOG)).toBe(144);
  });

  it("extracts a value above the budget", () => {
    expect(parseFirstLoadJs(OVER_BUDGET_LOG)).toBe(171);
    expect(171).toBeGreaterThan(BUDGET_KB);
  });

  it("returns null when the route table is absent", () => {
    expect(parseFirstLoadJs(NO_ROUTE_TABLE_LOG)).toBeNull();
  });

  it("does not mistake /_not-found for /", () => {
    expect(parseFirstLoadJs(NOT_FOUND_ONLY_LOG)).toBeNull();
  });
});

describe("check-first-load-budget CLI", () => {
  it("exits 0 under the budget", () => {
    const result = withLogFile(UNDER_BUDGET_LOG, (logPath: string) =>
      runScript([logPath])
    );
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("144 kB");
  });

  it("exits 1 over the budget", () => {
    const result = withLogFile(OVER_BUDGET_LOG, (logPath: string) =>
      runScript([logPath])
    );
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("over the 165 kB budget");
  });

  it("fails loudly when the route table is absent", () => {
    const result = withLogFile(NO_ROUTE_TABLE_LOG, (logPath: string) =>
      runScript([logPath])
    );
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("not found");
  });

  it("says the build failed when the log shows a failed build", () => {
    const result = withLogFile(FAILED_BUILD_LOG, (logPath: string) =>
      runScript([logPath])
    );
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("the build failed");
    expect(result.stderr).not.toContain("may have changed format");
  });

  it("blames the format only when the build did not report a failure", () => {
    const result = withLogFile(NO_TABLE_NO_FAILURE_LOG, (logPath: string) =>
      runScript([logPath])
    );
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("may have changed format");
  });

  it("exits 1 with a clean message when the log file is missing", () => {
    const dir = mkdtempSync(join(tmpdir(), "budget-test-"));
    try {
      const result = runScript([join(dir, "missing.log")]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("Cannot read build log");
      expect(result.stderr).not.toContain("at readFileSync");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exits 2 without a log path", () => {
    const result = runScript([]);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("Usage");
  });
});
