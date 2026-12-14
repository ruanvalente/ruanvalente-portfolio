import { expect, test, type Page } from "@playwright/test";

const opening = "[data-portfolio-opening]";
const cover = "[data-opening-placeholder]";

function observeMedia(page: Page) {
  const urls = new Set<string>();
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/opening/")) urls.add(path);
  });
  return urls;
}

async function coverIsOnTop(page: Page) {
  return page.getByRole("heading", { level: 1 }).evaluate((heading) => {
    const rect = heading.getBoundingClientRect();
    const topmost = document.elementFromPoint(
      rect.x + rect.width / 2,
      rect.y + 12
    );
    return Boolean(
      topmost?.closest("[data-opening-placeholder], [data-portfolio-opening]")
    );
  });
}

test.describe("full-screen opening", () => {
  test.use({ reducedMotion: "no-preference" });

  test("covers the hero before hydration and reveals the same Home after the ribbon", async ({
    page,
  }) => {
    const media = observeMedia(page);
    let release!: () => void;
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      /\/_next\/static\/chunks\/[^/]+\.js(?:\?|$)/,
      async (route) => {
        await hold;
        await route.continue();
      }
    );
    let documentRequests = 0;
    page.on("request", (request) => {
      if (
        request.isNavigationRequest() &&
        request.resourceType() === "document" &&
        request.frame() === page.mainFrame()
      )
        documentRequests++;
    });
    await page.emulateMedia({ colorScheme: "light" });
    const response = await page.goto("/", { waitUntil: "commit" });

    try {
      await expect(page.locator(cover)).toBeVisible();
      expect(await coverIsOnTop(page)).toBe(true);
    } finally {
      release();
    }

    const panel = page.locator(opening);
    await expect(panel).toBeVisible();
    expect(await coverIsOnTop(page)).toBe(true);
    expect(await response?.text()).not.toContain("/opening/copper");
    await expect(panel.locator("video")).toHaveAttribute(
      "src",
      "/opening/copper-light.mp4"
    );
    await expect.poll(() => [...media]).toEqual(["/opening/copper-light.mp4"]);
    await expect(panel).toBeHidden({ timeout: 5500 });
    await expect(page.locator("[data-opening-revealed]")).toHaveCount(1);
    expect(await coverIsOnTop(page)).toBe(false);
    expect(documentRequests).toBe(1);
  });

  test("uses the dark ribbon in mobile PT-BR, keeps skip, and opens again on reload without replay", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/pt-br");
    const panel = page.locator(opening);
    const skip = panel.getByRole("button", { name: "Pular abertura" });
    await expect(skip).toBeVisible();
    const first = await panel.locator("blockquote").innerText();
    await expect(panel.locator("video")).toHaveAttribute(
      "src",
      "/opening/copper-dark.mp4"
    );
    await skip.click();
    await expect(panel).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Rever abertura" })
    ).toHaveCount(0);

    await page.reload();
    await expect(skip).toBeVisible();
    await expect(panel.locator("blockquote")).not.toHaveText(first);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("keeps the focused source and the same quote beyond the automatic deadline", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/");
    const panel = page.locator(opening);
    await expect(panel).toBeVisible();
    const source = panel.getByRole("link");
    const quote = await panel.locator("blockquote").innerText();
    await source.focus();
    await page.clock.runFor(5000);
    await expect(source).toBeFocused();
    await expect(panel.locator("blockquote")).toHaveText(quote);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("does not reopen late if hydration misses the first-paint deadline", async ({
    page,
  }) => {
    const media = observeMedia(page);
    let release!: () => void;
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      /\/_next\/static\/chunks\/[^/]+\.js(?:\?|$)/,
      async (route) => {
        await hold;
        await route.continue();
      }
    );
    await page.goto("/", { waitUntil: "commit" });
    try {
      await expect(page.locator(cover)).toBeVisible();
      await expect(page.locator(cover)).toBeHidden({ timeout: 2200 });
      expect(await coverIsOnTop(page)).toBe(false);
    } finally {
      release();
    }
    await page.waitForLoadState("load");
    await expect(page.locator(opening)).toHaveCount(0);
    expect([...media]).toEqual([]);
  });

  test("keeps Skip reachable at 320px with doubled text", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.route("**/pt-br", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "</head>",
        "<style>html { font-size: 200% !important; }</style></head>"
      );
      await route.fulfill({ response, body });
    });
    await page.goto("/pt-br");
    const panel = page.locator(opening);
    const skip = panel.getByRole("button", { name: "Pular abertura" });
    await expect(skip).toBeInViewport();
    const width = await panel.evaluate((el) => ({
      content: el.scrollWidth,
      visible: el.clientWidth,
    }));
    expect(width.content).toBeLessThanOrEqual(width.visible);
    await skip.click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("does not autoplay on a deep link", async ({ page }) => {
    const media = observeMedia(page);
    await page.goto("/pt-br#experience");
    await expect(page.locator("#experience")).toBeInViewport();
    await expect(page.locator(opening)).toBeHidden();
    await expect(page.locator(cover)).toBeHidden();
    expect([...media]).toEqual([]);
  });

  test("dismisses when the visitor scrolls instead of locking the page", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(opening)).toBeVisible();
    await page.evaluate(() =>
      window.scrollTo({ top: 400, behavior: "instant" })
    );
    await expect(page.locator(opening)).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(300);
  });

  test("unavailable media does not prevent using the Home", async ({
    page,
  }) => {
    await page.route("**/opening/*.mp4", (route) => route.abort());
    await page.goto("/");
    await expect(page.locator("[data-opening-revealed]")).toHaveCount(1);
    await expect(page.locator(opening)).toBeHidden();
    await expect(
      page.getByRole("link", { name: "View Projects", exact: true })
    ).toBeVisible();
  });
});

test("skips the opening and downloads no effect with reduced motion", async ({
  page,
}) => {
  const media = observeMedia(page);
  await page.goto("/pt-br");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Ruan Valente"
  );
  await expect(page.locator(opening)).toBeHidden();
  await expect(page.locator(cover)).toBeHidden();
  expect([...media]).toEqual([]);
});

test.describe("opening without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "no-preference" });
  test("the server-rendered Home is available immediately without a cover", async ({
    page,
  }) => {
    const media = observeMedia(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ruan Valente"
    );
    await expect(page.locator(opening)).toBeHidden();
    await expect(page.locator(cover)).toBeHidden();
    expect([...media]).toEqual([]);
  });
});
