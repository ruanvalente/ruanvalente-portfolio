import { expect, test, type Page } from "@playwright/test";

import {
  editorialExample,
  type EditorialExample,
} from "../fixtures/admin-editorial";

async function openExample(
  page: Page,
  example: EditorialExample,
  theme: "light" | "dark",
  textScale = 100,
  advance: "preview" | "review" = "preview"
) {
  await page.goto("/");
  const css = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links: HTMLLinkElement[]) => links.map(({ href }) => href));
  const bodyClass = await page.locator("body").getAttribute("class");
  await page.setContent(
    `<!doctype html><html lang="pt-BR" data-theme="${theme}" style="font-size:${textScale}%"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${css.map((url) => `<link rel="stylesheet" href="${url}">`).join("")}
    </head><body class="${bodyClass ?? ""}">${editorialExample(example, advance)}</body></html>`
  );
  await page.evaluate(() => document.fonts.ready);
}

const examples = [
  { example: "normal", theme: "light", width: 1440, height: 900 },
  { example: "normal", theme: "dark", width: 390, height: 844 },
  { example: "pending", theme: "light", width: 390, height: 844 },
  { example: "pending", theme: "dark", width: 1440, height: 900 },
  { example: "error", theme: "light", width: 320, height: 640, scale: 200 },
  { example: "error", theme: "dark", width: 390, height: 844 },
  { example: "preview", theme: "light", width: 390, height: 844 },
] as const;

for (const { example, theme, width, height, ...options } of examples) {
  test(`editorial fixture: ${example}, ${theme}, ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height });
    const preview = example === "preview";
    const advanceKind = preview || width >= 768 ? "review" : "preview";
    await openExample(
      page,
      example,
      theme,
      "scale" in options ? options.scale : undefined,
      advanceKind
    );
    const text = page.getByRole("textbox", { name: "Tecnologias" });
    const advance = page.getByRole("button", {
      name: advanceKind === "review" ? "Revisar publicação" : "Prévia",
    });
    const save = page.getByRole("button", { name: "Salvar rascunho" });

    await expect(advance).toBeVisible();
    if (preview) {
      await expect(save).toHaveCount(0);
    } else {
      await expect(text).toBeVisible();
      await expect(save).toBeVisible();
      const fieldBox = await text.boundingBox();
      const footerBox = await page
        .getByRole("group", { name: "Ações editoriais" })
        .boundingBox();
      expect(footerBox!.y).toBeGreaterThan(fieldBox!.y + fieldBox!.height);
    }
    if (example === "pending") {
      await expect(page.getByRole("status")).toHaveText("Salvando rascunho…");
      await expect(save).toBeDisabled();
      await expect(advance).toBeDisabled();
    }
    if (example === "error") {
      const fieldError = page.getByText("Erro: Escreva o cargo em português.");
      const alert = page.getByRole("alert");
      await expect(fieldError).toBeVisible();
      await expect(alert).toBeVisible();
      const messageBox = await alert.boundingBox();
      const saveBox = await save.boundingBox();
      expect(saveBox!.y).toBeGreaterThan(messageBox!.y + messageBox!.height);
      await expect(advance).toBeDisabled();
    }

    await expect(
      page.getByRole("group", { name: "Ações editoriais" })
    ).toHaveCSS("display", "flex");
    const overflow = await page
      .locator("main :is(input,textarea,label,button,[role=group],p)")
      .evaluateAll((nodes) =>
        nodes.some((node) => {
          const bounds = node.getBoundingClientRect();
          return (
            bounds.left < 0 ||
            bounds.right > window.innerWidth + 1 ||
            node.scrollWidth > node.clientWidth + 2
          );
        })
      );
    expect(overflow).toBe(false);
    await page.screenshot({
      path: info.outputPath(`editorial-${example}-${theme}-${width}.png`),
      fullPage: true,
    });
  });
}

test("keeps native language selection, visible focus and the last field reachable at 200% text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openExample(page, "error", "light", 200);
  const pt = page.getByRole("radio", { name: "PT-BR Completa" });
  const en = page.getByRole("radio", { name: "EN Pendente" });
  const company = page.getByRole("textbox", { name: "Empresa" });
  const title = page.getByRole("textbox", { name: "Cargo" });
  const tech = page.getByRole("textbox", { name: "Tecnologias" });
  const save = page.getByRole("button", { name: "Salvar rascunho" });

  await page.keyboard.press("Tab");
  await expect(company).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(pt).toBeFocused();
  await expect(pt).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(en).toBeFocused();
  await expect(en).toBeChecked();
  await expect(pt).not.toBeChecked();
  await expect(page.locator("label").filter({ has: en })).toHaveCSS(
    "outline-style",
    "solid"
  );

  await page.keyboard.press("Tab");
  await expect(title).toBeFocused();
  await expect(title).toHaveAccessibleDescription(
    "Use o cargo no idioma selecionado. Erro: Escreva o cargo em português."
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(tech).toBeFocused();
  await expect(tech).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await expect(save).toBeFocused();
  await expect(save).toBeInViewport({ ratio: 1 });
  await expect(save).toHaveCSS("outline-style", "solid");
});
