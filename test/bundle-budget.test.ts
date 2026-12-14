// @vitest-environment node
import { once } from "node:events";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import {
  BUDGET_BYTES,
  checkHomeJs,
  checkHomeRoutes,
  splitRequests,
  layoutShiftScore,
  homeScriptUrls,
} from "../scripts/check-home-js-budget.mjs";

const HOME = new URL("http://127.0.0.1:3000/");
const SCRIPT = '<script src="/chunks/app.js"></script>';

async function withServer<T>(
  handler: RequestListener,
  run: (url: URL) => Promise<T>
) {
  const server = createServer(handler).listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  try {
    return await run(new URL(`http://127.0.0.1:${port}/`));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function fixture(
  html: string,
  body: Buffer,
  options: { status?: number; contentType?: string; gzip?: boolean } = {}
): RequestListener {
  return (request, response) => {
    if (request.url === "/") {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      response.end(html);
      return;
    }

    expect(request.headers["accept-encoding"]).toBe("gzip");
    response.writeHead(options.status ?? 200, {
      "Content-Type": options.contentType ?? "application/javascript",
      ...(options.gzip ? { "Content-Encoding": "gzip" } : {}),
    });
    response.end(body);
  };
}

describe("initial Home scripts", () => {
  it("uses script and preload URLs once, excluding inline and legacy scripts", () => {
    const html = `
      <link href='/chunks/app.js#preload' rel="preload" as=script />
      <link rel="modulepreload" href="/chunks/module.js">
      <link rel="preload" as="style" href="/styles.css">
      <script src="/chunks/app.js" defer></script>
      <script nomodule src="/chunks/legacy.js"></script>
      <script type="application/ld+json">{"src": "/chunks/not-a-script.js"}</script>
      <!-- <script src="/chunks/comment.js"></script> -->
    `;

    expect(homeScriptUrls(html, HOME).map((url) => url.pathname)).toEqual([
      "/chunks/app.js",
      "/chunks/module.js",
    ]);
  });

  it("rejects third-party scripts rather than silently undercounting them", () => {
    expect(() =>
      homeScriptUrls('<script src="//cdn.invalid/app.js"></script>', HOME)
    ).toThrow("outside the Home origin");
  });

  it("rejects HTML without measurable scripts", () => {
    expect(() => homeScriptUrls("<main>Hello</main>", HOME)).toThrow(
      "No initial scripts found"
    );
  });
});

describe("initial Home JS budget", () => {
  it("counts encoded bytes and not the gzip-decoded JavaScript", async () => {
    const text = Buffer.from("console.log('ok');\n".repeat(500));
    const compressed = gzipSync(text);
    const result = await withServer(
      fixture(SCRIPT, compressed, { gzip: true }),
      (url) => checkHomeJs(url, compressed.length)
    );

    expect(result).toEqual({ bytes: compressed.length, scripts: 1 });
    expect(result.bytes).toBeLessThan(text.length);
  });

  it("fails when the combined payload exceeds the budget by one byte", async () => {
    const html = `${SCRIPT}<script src="/chunks/other.js"></script>`;
    const part = Buffer.alloc(BUDGET_BYTES / 2);
    await withServer(fixture(html, part), async (url) => {
      await expect(checkHomeJs(url)).resolves.toEqual({
        bytes: BUDGET_BYTES,
        scripts: 2,
      });
      await expect(checkHomeJs(url, BUDGET_BYTES - 1)).rejects.toThrow(
        "over the 249999-byte budget"
      );
    });
  });

  it.each([
    { status: 404, contentType: "application/javascript" },
    { status: 200, contentType: "text/html" },
  ])("fails for an unexpected asset response: %j", async (options) => {
    await withServer(fixture(SCRIPT, Buffer.from("bad"), options), (url) =>
      expect(checkHomeJs(url)).rejects.toThrow(
        "Unexpected response for /chunks/app.js"
      )
    );
  });

  it("fails for an empty script instead of treating it as zero bytes", async () => {
    await withServer(fixture(SCRIPT, Buffer.alloc(0)), (url) =>
      expect(checkHomeJs(url)).rejects.toThrow("Empty script")
    );
  });
});

it("fails on PT-BR at 250001 bytes even if EN passes", async () => {
  await withServer(
    (request, response) => {
      if (request.url === "/" || request.url === "/pt-br") {
        response.writeHead(200, { "Content-Type": "text/html" });
        const script = request.url === "/" ? "en" : "pt";
        response.end(`<script src="/${script}.js"></script>`);
        return;
      }
      response.writeHead(200, { "Content-Type": "application/javascript" });
      response.end(
        Buffer.alloc(request.url === "/en.js" ? 10 : BUDGET_BYTES + 1)
      );
    },
    async (origin) => {
      await expect(checkHomeRoutes(origin, BUDGET_BYTES + 1)).resolves.toEqual([
        { route: "/", bytes: 10, scripts: 1 },
        { route: "/pt-br", bytes: BUDGET_BYTES + 1, scripts: 1 },
      ]);
      await expect(checkHomeRoutes(origin)).rejects.toThrow(
        "Initial Home JS (/pt-br): 250001 bytes"
      );
    }
  );
});

it("still treats a declared script requested late as initial", () => {
  const initial = "http://127.0.0.1/initial.js?v=1";
  const extra = "http://127.0.0.1/extra.js";
  const resources = [
    { url: initial + "#src", startTime: 50, bytes: 10 },
    { url: extra, startTime: 20, bytes: 3 },
    { url: extra + "?later=1", startTime: 30, bytes: 7 },
  ];
  expect(splitRequests([initial], resources, 30)).toEqual({
    initial: [{ ...resources[0], url: initial }],
    runtimeBeforeThemeEffect: [resources[1]],
    runtimeAfterThemeEffect: [resources[2]],
  });
});

it("reports the largest shift session without counting recent input", () => {
  expect(
    layoutShiftScore([
      { startTime: 0, value: 0.25, hadRecentInput: false },
      { startTime: 950, value: 0.125, hadRecentInput: false },
      { startTime: 1950, value: 0.125, hadRecentInput: false },
      { startTime: 2000, value: 0.75, hadRecentInput: true },
    ])
  ).toBe(0.375);
  expect(layoutShiftScore([])).toBe(0);
});
