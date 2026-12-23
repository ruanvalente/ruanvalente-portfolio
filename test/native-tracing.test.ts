// @vitest-environment node
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const configUrl = new URL("../next.config.mjs", import.meta.url).href;
const muslBinaries = [
  "./node_modules/@img/sharp-linuxmusl-x64/**/*",
  "./node_modules/@img/sharp-libvips-linuxmusl-x64/**/*",
];

type BuildTarget = {
  vercel: string;
  environment: string;
  platform: string;
  arch: string;
  libc: string;
};

const defaults: BuildTarget = {
  vercel: "1",
  environment: "preview",
  platform: "linux",
  arch: "x64",
  libc: "2.34",
};

function loadConfig(target: Partial<BuildTarget>) {
  const script = `
    const target = JSON.parse(process.argv[1]);
    process.env.VERCEL = target.vercel;
    process.env.VERCEL_ENV = target.environment;
    Object.defineProperty(process, "platform", { value: target.platform });
    Object.defineProperty(process, "arch", { value: target.arch });
    process.report.getReport = () => ({
      header: { glibcVersionRuntime: target.libc }
    });
    const { default: config } = await import(process.argv[2]);
    console.log(JSON.stringify(config));
  `;

  return JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        script,
        JSON.stringify({ ...defaults, ...target }),
        configUrl,
      ],
      { encoding: "utf8" }
    )
  );
}

describe("native tracing target", () => {
  const cases: [string, Partial<BuildTarget>, boolean][] = [
    ["Vercel preview", {}, true],
    ["Vercel production", { environment: "production" }, true],
    ["Vercel development", { environment: "development" }, false],
    ["custom environment", { environment: "staging" }, false],
    ["unset Vercel environment", { environment: "" }, false],
    [
      "local production build",
      { vercel: "", environment: "production" },
      false,
    ],
    ["Linux musl", { libc: "" }, false],
    ["Linux arm64", { arch: "arm64" }, false],
    ["macOS", { platform: "darwin" }, false],
    ["Windows", { platform: "win32" }, false],
  ];

  it.each(cases)("%s", (_name, target, enabled) => {
    const config = loadConfig(target);
    if (enabled) {
      expect(config.outputFileTracingExcludes).toEqual({
        "/*": muslBinaries,
        "next-server": muslBinaries,
      });
    } else {
      expect(config).not.toHaveProperty("outputFileTracingExcludes");
    }
    expect(config.outputFileTracingIncludes).toEqual({
      "/api/admin/**/resumes/**": [
        "./node_modules/pdf-lib/dist/pdf-lib.min.js",
      ],
    });
  });
});
