import { expect, test, type Page } from "@playwright/test";

import copy from "../../content/copy.json";
import content from "../../content/experiences.json";

async function trackEntrances(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("animationstart", ({ target }) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.parentElement?.hasAttribute("data-experience-entered")) {
        return;
      }

      const count = Number(target.dataset.qaEntrances ?? 0);
      target.dataset.qaEntrances = String(count + 1);
    });
  });
}

for (const { label, route, viewport } of [
  { label: "desktop", route: "/", viewport: { width: 1440, height: 900 } },
  { label: "mobile", route: "/pt-br", viewport: { width: 390, height: 844 } },
]) {
  test(`plays only once per card on ${label}, without hiding content`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await trackEntrances(page);
    await page.goto(route);

    const section = page.locator("#experience");
    const entries = section.locator("[data-ui=career-path] > li");
    const firstCard = entries.first().locator(":scope > .card");
    const lastCard = entries.last().locator(":scope > .card");

    await expect(firstCard).toHaveCSS("opacity", "1");
    await expect(firstCard).not.toBeInViewport();
    await expect(section.locator("[data-experience-entered]")).toHaveCount(0);

    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toHaveAttribute("data-qa-entrances", "1");
    await expect(firstCard).toHaveCSS("opacity", "1");
    await expect(firstCard).toHaveCSS("transform", "none");
    await expect(lastCard).not.toHaveAttribute("data-qa-entrances");

    await lastCard.scrollIntoViewIfNeeded();
    await expect(lastCard).toHaveAttribute("data-qa-entrances", "1");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(firstCard).not.toBeInViewport();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toBeInViewport();
    await expect(firstCard).toHaveCSS("transform", "none");
    await expect(firstCard).toHaveAttribute("data-qa-entrances", "1");
  });
}

test("the anchor opens a static and keyboard-friendly timeline with reduced motion", async ({
  page,
}) => {
  await trackEntrances(page);
  await page.goto("/pt-br#experience");
  const section = page.locator("#experience");
  const first = section.locator("[data-ui=career-path] > li").first();
  const card = first.locator(":scope > .card");
  const summary = first.locator("summary");
  await expect(card).toBeInViewport();
  await expect(card).toHaveCSS("animation-name", "none");
  await expect(card).toHaveCSS("transform", "none");
  await expect(card).not.toHaveAttribute("data-qa-entrances");
  await expect(section.locator("[data-experience-entered]")).toHaveCount(0);
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(summary).toBeFocused();
  await expect(first.locator("details")).toHaveAttribute("open", "");
});

test("switching to reduced motion stops an active entrance without replaying it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await trackEntrances(page);
  await page.goto("/");
  await page.addStyleTag({
    content: "[data-experience-entered] > .card { animation-duration: 5s; }",
  });
  const entry = page.locator("#experience [data-ui=career-path] > li").first();
  const card = entry.locator(":scope > .card");
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-qa-entrances", "1");
  await expect(card).not.toHaveCSS("transform", "none");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(entry).not.toHaveAttribute("data-experience-entered");
  await expect(card).toHaveCSS("transform", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(card).toHaveCSS("animation-name", "none");
  await expect(card).toHaveAttribute("data-qa-entrances", "1");
});

test("alternates desktop cards without changing reading or keyboard order", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const navigation = page
    .getByRole("navigation", { name: copy.strings.en["nav.primary"] })
    .getByRole("link", {
      name: copy.strings.en["nav.experience"],
      exact: true,
    });
  await navigation.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#experience$/);

  const section = page.locator("#experience");
  const timeline = section.locator("[data-ui=career-path]");
  const cards = timeline.locator(":scope > li > .card");
  const headings = timeline.getByRole("heading", { level: 3 });
  await expect(headings).toHaveText(
    content.experiences.map(({ translations }) => translations.en.title)
  );
  const rail = (await timeline.boundingBox())!;
  const [left, right, third] = await Promise.all(
    [0, 1, 2].map((index) => cards.nth(index).boundingBox())
  );
  const center = rail.x + rail.width / 2;
  expect(left!.x + left!.width).toBeLessThan(center);
  expect(right!.x).toBeGreaterThan(center);
  expect(third!.x).toBeCloseTo(left!.x, 0);
  expect(right!.y).toBeGreaterThan(left!.y);

  const summaries = timeline.locator("summary");
  await summaries.first().focus();
  await page.keyboard.press("Enter");
  await expect(cards.first().locator("details")).toHaveAttribute("open", "");
  await page.keyboard.press("Tab");
  await expect(summaries.nth(1)).toBeFocused();
});

test.describe("the static mobile timeline", () => {
  test.use({ viewport: { width: 320, height: 640 }, javaScriptEnabled: false });

  test("fits the section at 200% text and keeps native disclosure available", async ({
    page,
  }) => {
    await page.route("**/pt-br", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "</head>",
        "<style>html { font-size: 200% !important; }</style></head>"
      );
      await route.fulfill({ response, body });
    });
    await page.goto("/pt-br#experience", { waitUntil: "domcontentloaded" });
    const section = page.locator("#experience");
    const timeline = section.locator("[data-ui=career-path]");
    const cards = timeline.locator(":scope > li > .card");
    const headings = timeline.getByRole("heading", { level: 3 });
    await expect(headings).toHaveText(
      content.experiences.map(({ translations }) => translations["pt-BR"].title)
    );
    await expect(timeline.locator(":scope > li").first()).toHaveAttribute(
      "data-current",
      "true"
    );
    await expect(cards.first()).toHaveCSS("animation-name", "none");
    await expect(section.locator("[data-experience-entered]")).toHaveCount(0);
    expect(
      await page
        .locator("html")
        .evaluate((root) => getComputedStyle(root).fontSize)
    ).toBe("32px");

    const [first, second] = await Promise.all(
      [0, 1].map((index) => cards.nth(index).boundingBox())
    );
    expect(second!.x).toBeCloseTo(first!.x, 0);
    expect(second!.y).toBeGreaterThan(first!.y);

    await timeline.locator("summary").first().focus();
    await page.keyboard.press("Space");
    await expect(cards.first().locator("details")).toHaveAttribute("open", "");
    await expect(
      cards.first().getByText("HTML5", { exact: true })
    ).toBeVisible();
    expect(await section.evaluate((element) => element.scrollWidth)).toBe(320);
  });
});
