import { expect, test, type Page } from "@playwright/test";

const opening = "[data-portfolio-opening]";

function observeMedia(page: Page) {
  const urls = new Set<string>();
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/opening/")) urls.add(path);
  });
  return urls;
}

test.describe("opening with motion enabled", () => {
  test.use({ reducedMotion: "no-preference" });

  test("plays the approved ribbon once per session, with attributed text and no HTML preload", async ({
    page,
  }) => {
    const media = observeMedia(page);
    await page.emulateMedia({ colorScheme: "light" });
    const response = await page.goto("/");
    expect(await response?.text()).not.toContain("/opening/copper");

    const panel = page.locator(opening);
    await expect(panel).toBeVisible();
    await expect(panel.locator("blockquote")).not.toBeEmpty();
    await expect(panel.locator("figcaption cite")).not.toBeEmpty();
    await expect(panel.getByRole("link")).toHaveAttribute(
      "href",
      /^https:\/\//
    );
    await expect(panel.locator("video")).toHaveAttribute(
      "src",
      "/opening/copper-light.mp4"
    );
    await expect.poll(() => [...media]).toEqual(["/opening/copper-light.mp4"]);

    await expect(panel).toBeHidden({ timeout: 5000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ruan Valente"
    );
    await page.reload();
    await expect(page.locator(opening)).toBeHidden();
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem("portfolio-opening-seen")
      )
    ).toBe("1");
  });

  test("replays on mobile in the current language and theme, changes quote, and restores keyboard focus", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/pt-br");

    const panel = page.locator(opening);
    await expect(
      panel.getByRole("button", { name: "Pular abertura" })
    ).toBeVisible();
    const firstQuote = await panel.locator("blockquote").innerText();
    await expect(panel.locator("video")).toHaveAttribute(
      "src",
      "/opening/copper-dark.mp4"
    );
    await panel.getByRole("button", { name: "Pular abertura" }).click();
    await expect(panel).toBeHidden();

    const replay = page.getByRole("button", { name: "Rever abertura" });
    await replay.focus();
    await page.keyboard.press("Enter");
    await expect(
      panel.getByRole("button", { name: "Pular abertura" })
    ).toBeFocused();
    await expect(panel.locator("blockquote")).not.toHaveText(firstQuote);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(replay).toBeFocused();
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

  test("does not autoplay on a deep link and leaves the destination visible", async ({
    page,
  }) => {
    const media = observeMedia(page);
    await page.goto("/pt-br#experience");
    await expect(page.locator("#experience")).toBeInViewport();
    await expect(page.locator(opening)).toBeHidden();
    expect([...media]).toEqual([]);
  });

  test("dismisses when the user scrolls instead of blocking navigation", async ({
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
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("portfolio-opening-seen"))
      )
      .toBe("1");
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
  await expect(
    page.getByRole("button", { name: "Rever abertura" })
  ).toBeHidden();
  expect([...media]).toEqual([]);
});

test.describe("opening without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "no-preference" });
  test("does not replace the server-rendered Home or show an inert button", async ({
    page,
  }) => {
    const media = observeMedia(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ruan Valente"
    );
    await expect(page.locator(opening)).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Replay opening" })
    ).toBeHidden();
    expect([...media]).toEqual([]);
  });
});
