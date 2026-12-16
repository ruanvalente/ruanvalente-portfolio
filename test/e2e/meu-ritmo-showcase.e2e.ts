import { expect, test } from "@playwright/test";

const locales = [
  { path: "/", width: 1280, label: "Guided reading" },
  { path: "/pt-br", width: 390, label: "Leitura guiada" },
];

for (const { path, width, label } of locales) {
  test(`showcases Meu Ritmo first at ${width}px (${path})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${path}#showcase`);

    const cards = page.locator("#showcase article");
    await expect(cards.nth(0)).toHaveAttribute("id", "showcase-meu-ritmo");
    await expect(cards.nth(1)).toHaveAttribute("id", "showcase-vero-preco");

    const card = cards.first();
    await expect(
      card.getByRole("heading", { name: "Meu Ritmo" })
    ).toBeVisible();
    await expect(card.getByText(`${label} · PT-BR`)).toBeVisible();
    await expect(card.locator("mark")).toHaveText("mansinho");
    await expect(card.getByRole("button")).toHaveCount(0);
    await expect(card.getByRole("link")).toHaveCount(2);
    await expect(card.getByRole("link").nth(0)).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/meu-ritmo"
    );
    await expect(card.getByRole("link").nth(1)).toHaveAttribute(
      "href",
      "https://meu-ritmo-eight.vercel.app/"
    );
    expect(await card.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(
      await card.evaluate((node) => node.clientWidth)
    );
  });
}
