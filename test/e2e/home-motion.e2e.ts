import { expect, test, type Locator, type Page } from "@playwright/test";

const cardLists = [
  ["featured projects", "#showcase [data-scroll-card]"],
  ["project catalog", "#projects [data-scroll-card]"],
  ["work experience", "#experience [data-scroll-card]"],
] as const;

function opacity(card: Locator) {
  return card
    .locator(":scope > :first-child")
    .evaluate((element) => Number(getComputedStyle(element).opacity));
}

function alignAnchor(anchor: Locator, portion: number) {
  return anchor.evaluate((element, portion) => {
    const height =
      window.visualViewport?.height ?? document.documentElement.clientHeight;
    const top =
      window.scrollY + element.getBoundingClientRect().top - height * portion;
    window.scrollTo({ top, behavior: "instant" });
  }, portion);
}

async function aPartialCard(card: Locator) {
  await expect.poll(() => opacity(card)).toBeGreaterThan(0.1);
  await expect.poll(() => opacity(card)).toBeLessThan(0.9);
}

async function checkSequence(page: Page, selector: string) {
  const entries = page.locator(selector);
  const first = entries.nth(0);
  const second = entries.nth(1);
  const third = entries.nth(2);

  await alignAnchor(first, 0.855);
  await aPartialCard(first);
  const firstProgress = await opacity(first);
  await expect.poll(() => opacity(second)).toBe(0);

  await alignAnchor(second, 0.855);
  await aPartialCard(second);
  await expect.poll(() => opacity(first)).toBe(1);
  await expect.poll(() => opacity(third)).toBe(0);

  await alignAnchor(third, 0.855);
  await aPartialCard(third);
  await expect.poll(() => opacity(second)).toBe(1);

  await alignAnchor(first, 0.855);
  await expect.poll(() => opacity(second)).toBe(0);
  await expect.poll(() => opacity(third)).toBe(0);
  await expect.poll(() => opacity(first)).toBeCloseTo(firstProgress, 1);
  await alignAnchor(second, 0.855);
  await aPartialCard(second);
}

for (const { label, route, viewport } of [
  { label: "desktop", route: "/", viewport: { width: 1440, height: 900 } },
  { label: "mobile", route: "/pt-br", viewport: { width: 390, height: 844 } },
]) {
  test.describe(label, () => {
    test.use({ reducedMotion: "no-preference", viewport });

    for (const [name, selector] of cardLists) {
      test(`${name} reveal one by one and follow reverse scroll`, async ({
        page,
      }) => {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await checkSequence(page, selector);
      });
    }
  });
}

test("a focused card stays legible and reduced motion disables the movement immediately", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#experience");
  const entries = page.locator("#experience [data-scroll-card]");
  const first = entries.first();
  const surface = first.locator(":scope > :first-child");
  await expect(first).toBeInViewport();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await expect.poll(() => opacity(entries.last())).toBe(0);
  await alignAnchor(first, 0.85);
  await aPartialCard(first);

  await first
    .locator("summary")
    .evaluate((element) =>
      (element as HTMLElement).focus({ preventScroll: true })
    );
  await expect(surface).toHaveCSS("opacity", "1");
  await expect(surface).toHaveCSS("translate", "none");
  await first.locator("summary").blur();
  await alignAnchor(first, 0.85);
  await aPartialCard(first);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(surface).toHaveCSS("opacity", "1");
  await expect(surface).toHaveCSS("translate", "none");
});

test("a direct project link opens a completely visible card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/pt-br#showcase-ninho");
  const target = page.locator("#showcase-ninho");
  await expect(target).toBeInViewport();
  await expect(target).toHaveCSS("opacity", "1");
  await expect(target).toHaveCSS("translate", "none");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "no-preference" });

  test("headings, links and motion surfaces remain readable", async ({
    page,
  }) => {
    await page.goto("/pt-br");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Ruan Valente"
    );
    const surface = page
      .locator("#showcase [data-scroll-card] > :first-child")
      .last();
    await expect(surface).toHaveCSS("opacity", "1");
    await expect(surface).toHaveCSS("translate", "none");
    await expect(
      page.locator("[data-home-hero] [data-hero-motion]").first()
    ).toHaveCSS("animation-name", "none");
  });
});
