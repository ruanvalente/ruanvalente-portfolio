import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

for (const { lang, path, width, height } of [
  { lang: "en", path: "/", width: 1440, height: 900 },
  { lang: "pt-BR", path: "/pt-br", width: 320, height: 640 },
]) {
  test(`shows only the static artwork in ${lang} without JavaScript`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    if (width === 320) {
      await page.route("**/pt-br", async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          "</head>",
          "<style>html { font-size: 200% !important; }</style></head>"
        );
        await route.fulfill({ response, body });
      });
    }
    await page.goto(path);

    const artwork = page.locator('img[src="/showcase-copper.svg"]');
    await expect(artwork).toHaveCount(1);
    const card = page.locator("#showcase-vero-preco");
    await expect(card.locator('img[src="/showcase-copper.svg"]')).toHaveCount(
      1
    );
    await artwork.scrollIntoViewIfNeeded();
    await expect(artwork).toBeInViewport();
    await expect
      .poll(() =>
        artwork.evaluate((image: HTMLImageElement) => image.naturalWidth)
      )
      .toBeGreaterThan(0);
    if (width === 320) {
      await expect(page.locator("html")).toHaveCSS("font-size", "32px");
    }
    await expect(card.locator("canvas, button")).toHaveCount(0);

    const repository = card.locator(
      'a[href="https://github.com/ruanvalente/ver-o-preco-marketplace"]'
    );
    await repository.focus();
    await expect(repository).toBeFocused();
  });
}
