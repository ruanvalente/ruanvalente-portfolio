import { chromium } from "@playwright/test";
import {
  checkHomeRoutes,
  homeScriptUrls,
  BUDGET_BYTES,
  splitRequests,
  layoutShiftScore,
} from "../../scripts/check-home-js-budget.mjs";

const OBSERVATION_MS = 2000;
const profiles = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};

function observeVitals() {
  const lcp = [];
  const shifts = [];
  let themeEffectMs;
  performance.setResourceTimingBufferSize(1000);
  new PerformanceObserver((list) => lcp.push(...list.getEntries())).observe({
    type: "largest-contentful-paint",
    buffered: true,
  });
  new PerformanceObserver((list) => shifts.push(...list.getEntries())).observe({
    type: "layout-shift",
    buffered: true,
  });
  const theme = new MutationObserver((mutations) => {
    if (mutations.some(({ target }) => target === document.documentElement)) {
      themeEffectMs = performance.now();
      theme.disconnect();
    }
  });
  theme.observe(document, {
    attributes: true,
    attributeFilter: ["data-theme"],
    subtree: true,
  });

  window.readHomeLab = (responses) => {
    const byUrl = new Map(responses);
    return {
      themeEffectMs,
      lcpMs: lcp.at(-1)?.startTime ?? null,
      shifts: shifts.map(({ startTime, value, hadRecentInput }) => ({
        startTime,
        value,
        hadRecentInput,
      })),
      resources: performance
        .getEntriesByType("resource")
        .filter(({ name }) => byUrl.has(name))
        .map(({ name, startTime, encodedBodySize }) => ({
          url: name,
          startTime,
          bytes: encodedBodySize,
          encoding: byUrl.get(name),
        })),
    };
  };
}

async function visit(browser, url, profile) {
  const context = await browser.newContext({
    ...profile,
    colorScheme: "light",
    reducedMotion: "no-preference",
    serviceWorkers: "block",
  });
  try {
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const scripts = new Map();
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    session.on("Network.responseReceived", ({ response, type }) => {
      if (response.status !== 200) return;
      if (type !== "Script" && !/(?:java|ecma)script/i.test(response.mimeType))
        return;
      const header = Object.entries(response.headers).find(
        ([name]) => name.toLowerCase() === "content-encoding"
      );
      scripts.set(response.url, header?.[1] ?? "identity");
    });
    await page.addInitScript(observeVitals);
    const response = await page.goto(url.href, { waitUntil: "load" });
    if (!response?.ok() || response.url() !== url.href) {
      throw new Error(`Unexpected Home response: ${url.pathname}`);
    }
    const initial = homeScriptUrls(await response.text(), url).map(
      ({ href }) => href
    );
    await page.waitForTimeout(OBSERVATION_MS);
    const { themeEffectMs, lcpMs, shifts, resources } = await page.evaluate(
      (responses) => window.readHomeLab(responses),
      [...scripts]
    );
    if (themeEffectMs === undefined || lcpMs === null) {
      throw new Error(`Missing theme effect or LCP on ${url.pathname}`);
    }
    const requests = splitRequests(initial, resources, themeEffectMs);
    if (
      requests.initial.length !== initial.length ||
      resources.length !== scripts.size ||
      resources.some(({ bytes }) => bytes === 0)
    ) {
      throw new Error(`Incomplete script measurements on ${url.pathname}`);
    }
    const initialBytes = requests.initial.reduce(
      (sum, { bytes }) => sum + bytes,
      0
    );
    if (initialBytes > BUDGET_BYTES) {
      throw new Error(
        `Chromium initial Home JS (${url.pathname}): ${initialBytes} B, over ${BUDGET_BYTES} B`
      );
    }
    return { themeEffectMs, lcpMs, cls: layoutShiftScore(shifts), requests };
  } finally {
    await context.close();
  }
}

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:9037");
if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1") {
  throw new Error("Run this lab on a local production build (127.0.0.1).");
}
const budget = await checkHomeRoutes(origin);
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  const runs = [];
  for (let sample = 1; sample <= 5; sample += 1) {
    for (const [profile, settings] of Object.entries(profiles)) {
      for (const { route } of budget) {
        runs.push({
          route,
          profile,
          sample,
          ...(await visit(browser, new URL(route, origin), settings)),
        });
      }
    }
  }
  console.log(
    JSON.stringify(
      {
        node: process.version,
        chromium: browser.version(),
        observationMs: OBSERVATION_MS,
        budgetBytes: BUDGET_BYTES,
        budget,
        runs,
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
