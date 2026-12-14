import { once } from "node:events";
import { createServer, get } from "node:http";
import { buffer } from "node:stream/consumers";
import { fileURLToPath } from "node:url";

import next from "next";

export const BUDGET_BYTES = 250_000;
export const HOME_ROUTES = ["/", "/pt-br"];

const TAGS =
  /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>[\s\S]*?<\/script\s*>|<link\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTRIBUTES =
  /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

export function homeScriptUrls(html, home) {
  const urls = new Set();
  for (const [, script, link] of html
    .replace(/<!--[\s\S]*?-->/g, "")
    .matchAll(TAGS)) {
    const attrs = new Map(
      Array.from(
        (script ?? link).matchAll(ATTRIBUTES),
        ([, key, double, single, bare]) => [
          key.toLowerCase(),
          double ?? single ?? bare ?? "",
        ]
      )
    );
    const rel = (attrs.get("rel") ?? "").toLowerCase().split(/\s+/);
    const preload =
      rel.includes("modulepreload") ||
      (rel.includes("preload") && attrs.get("as")?.toLowerCase() === "script");
    const src =
      script === undefined
        ? preload && attrs.get("href")
        : !attrs.has("nomodule") && attrs.get("src");
    if (!src) continue;

    const url = new URL(src.replaceAll("&amp;", "&"), home);
    if (url.origin !== home.origin) {
      throw new Error(
        `Cannot measure a script outside the Home origin: ${url.href}`
      );
    }
    url.hash = "";
    urls.add(url.href);
  }
  if (urls.size === 0)
    throw new Error(`No initial scripts found on ${home.pathname}`);
  return [...urls].map((url) => new URL(url));
}

function getBody(url, { gzip = false, type }) {
  return new Promise((resolve, reject) => {
    const request = get(
      url,
      { headers: { "accept-encoding": gzip ? "gzip" : "identity" } },
      (response) => {
        if (
          response.statusCode !== 200 ||
          !type.test(response.headers["content-type"] ?? "")
        ) {
          response.resume();
          reject(
            new Error(
              `Unexpected response for ${url.pathname}: HTTP ${response.statusCode}, ${response.headers["content-type"] ?? "missing content type"}`
            )
          );
          return;
        }
        buffer(response).then(resolve, reject);
      }
    );
    request.setTimeout(10_000, () =>
      request.destroy(new Error(`Timed out: ${url.pathname}`))
    );
    request.once("error", reject);
  });
}

export async function checkHomeJs(home, maxBytes = BUDGET_BYTES) {
  const html = (
    await getBody(home, { type: /^text\/html(?:;|$)/i })
  ).toString();
  const scripts = homeScriptUrls(html, home);
  const sizes = await Promise.all(
    scripts.map(async (url) => {
      const body = await getBody(url, {
        gzip: true,
        type: /^(?:application|text)\/(?:javascript|ecmascript)(?:;|$)/i,
      });
      if (body.length === 0) throw new Error(`Empty script: ${url.pathname}`);
      return body.length;
    })
  );
  const bytes = sizes.reduce((sum, size) => sum + size, 0);
  if (bytes > maxBytes) {
    throw new Error(
      `Initial Home JS (${home.pathname}): ${bytes} bytes, over the ${maxBytes}-byte budget`
    );
  }
  return { bytes, scripts: scripts.length };
}

export async function checkHomeRoutes(origin, maxBytes = BUDGET_BYTES) {
  return Promise.all(
    HOME_ROUTES.map(async (route) => ({
      route,
      ...(await checkHomeJs(new URL(route, origin), maxBytes)),
    }))
  );
}

export function splitRequests(initialUrls, resources, themeEffectMs) {
  const initial = new Set(initialUrls);
  const groups = {
    initial: [],
    runtimeBeforeThemeEffect: [],
    runtimeAfterThemeEffect: [],
  };
  for (const request of resources) {
    const url = new URL(request.url);
    url.hash = "";
    const entry = { ...request, url: url.href };
    if (initial.has(url.href)) {
      groups.initial.push(entry);
      continue;
    }
    const group =
      request.startTime < themeEffectMs
        ? groups.runtimeBeforeThemeEffect
        : groups.runtimeAfterThemeEffect;
    group.push(entry);
  }
  return groups;
}

export function layoutShiftScore(entries) {
  let largest = 0;
  let total = 0;
  let start = -Infinity;
  let previous = -Infinity;
  for (const { startTime, value, hadRecentInput } of entries) {
    if (hadRecentInput) continue;
    if (startTime - previous >= 1000 || startTime - start >= 5000) {
      start = startTime;
      total = 0;
    }
    total += value;
    largest = Math.max(largest, total);
    previous = startTime;
  }
  return largest;
}

async function main() {
  const hostname = "127.0.0.1";
  const app = next({ dev: false, hostname, quiet: true });
  const server = createServer(app.getRequestHandler());
  try {
    await app.prepare();
    server.listen(0, hostname);
    await once(server, "listening");
    const origin = `http://${hostname}:${server.address().port}`;
    for (const { route, bytes, scripts } of await checkHomeRoutes(origin)) {
      console.log(
        `Initial Home JS (${route}): ${bytes} bytes across ${scripts} scripts (budget: ${BUDGET_BYTES} bytes)`
      );
    }
  } finally {
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    await app.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
