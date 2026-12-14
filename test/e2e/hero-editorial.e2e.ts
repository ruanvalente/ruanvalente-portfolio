import { expect, test } from "@playwright/test";

import profile from "../../content/profile.json";
import { translate } from "../../lib/i18n";

const size = { width: 390, height: 844 };

test("keeps the mobile bilingual portrait circular with an unobstructed title and floating badge", async ({
  page,
}) => {
  await page.setViewportSize(size);
  for (const [locale, route] of [
    ["en", "/"],
    ["pt-BR", "/pt-br"],
  ] as const) {
    await page.goto(route);
    const hero = page.locator("#hero");
    const heading = hero.getByRole("heading", { level: 1 });
    const photo = hero.getByRole("img", {
      name: profile.translations[locale].portraitAlt,
    });
    const badge = hero.getByText(translate(locale, "hero.status"), {
      exact: true,
    });
    const project = hero.getByRole("link", {
      name: translate(locale, "hero.cta.projects"),
    });
    const contact = hero.getByRole("link", {
      name: translate(locale, "hero.cta.contact"),
    });

    await expect(heading).toContainText(profile.translations[locale].role);
    await expect(badge).toBeVisible();
    await expect(photo).toBeVisible();
    const circle = (await photo.boundingBox())!;
    const status = (await badge.boundingBox())!;
    const title = (await heading.boundingBox())!;
    expect(circle.width).toBeCloseTo(circle.height, 0);
    expect(circle.x).toBeGreaterThan(title.x + size.width / 3);
    expect(circle.y).toBeLessThan(title.y + title.height);
    expect(status.y).toBeLessThan(circle.y + circle.height);
    expect(status.y + status.height).toBeGreaterThan(circle.y + circle.height);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(size.width);

    await project.focus();
    await page.keyboard.press("Tab");
    await expect(contact).toBeFocused();
    await expect(project).toHaveAttribute("href", "#projects");
    await expect(contact).toHaveAttribute("href", "#contact");
  }
});

test.describe("static hero access", () => {
  test.use({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    viewport: { width: 320, height: 640 },
  });

  test("stays legible at 200% text and keeps working CTAs without JavaScript", async ({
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
    await page.goto("/pt-br", { waitUntil: "domcontentloaded" });
    const hero = page.locator("#hero");
    const heading = hero.getByRole("heading", { level: 1 });
    const photo = hero.getByRole("img", {
      name: profile.translations["pt-BR"].portraitAlt,
    });
    const badge = hero.getByText(translate("pt-BR", "hero.status"), {
      exact: true,
    });
    const contact = hero.getByRole("link", {
      name: translate("pt-BR", "hero.cta.contact"),
    });

    await expect(heading).toBeVisible();
    await expect(photo).toBeVisible();
    await expect(badge).toBeVisible();
    const title = (await heading.boundingBox())!;
    const portrait = (await photo.boundingBox())!;
    expect(portrait.y).toBeGreaterThan(title.y + title.height);
    const status = (await badge.boundingBox())!;
    expect(status.y).toBeGreaterThan(portrait.y + portrait.height * 0.8);
    expect(await hero.evaluate((section) => section.scrollWidth)).toBe(320);
    expect(
      await page
        .locator("html")
        .evaluate((root) => getComputedStyle(root).fontSize)
    ).toBe("32px");

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: translate("pt-BR", "nav.skip") })
    ).toBeFocused();
    await contact.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#contact$/);
  });
});
