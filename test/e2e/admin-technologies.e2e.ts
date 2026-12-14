import { expect, test } from "@playwright/test";
import published from "../../content/technologies.json";

import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const draft = "/api/admin/drafts/technologies";
const publish = "/api/admin/publish/technologies";
const technology = "Framework sintético QA 81";
const id = "framework-sintetico-qa-81";

test("edits and orders catalog content privately and publishes only the exact reviewed revision", async ({
  page,
  context,
  browser,
}, info) => {
  test.setTimeout(60_000);
  await page.goto("/admin/tecnologias");
  await expect(page).toHaveURL(/\/admin$/);
  expect(
    (
      await page.request.put(draft, {
        headers: { Origin: adminQaOrigin },
        data: {},
      })
    ).status()
  ).toBe(401);
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir menu do painel" }).click();
  await page.getByRole("link", { name: "Tecnologias", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Tecnologias" })
  ).toBeVisible();
  const stale = await context.newPage();
  await stale.goto("/admin/tecnologias");

  await page.getByLabel("Nova tecnologia").fill(technology);
  await page.getByRole("button", { name: "Criar tecnologia" }).click();
  await page.getByLabel("Ícone da faixa").selectOption("React");
  await page.getByRole("button", { name: "Categorias", exact: true }).click();
  await page.getByRole("button", { name: "Nova categoria" }).click();
  await page.getByLabel("Nome da categoria (PT-BR)").fill("Categoria de QA");
  await page
    .getByLabel("Descrição da categoria (PT-BR)")
    .fill("Conteúdo sintético para validar a prévia.");
  await page.getByLabel("Nome da categoria (EN)").fill("QA Category");
  await page
    .getByLabel("Descrição da categoria (EN)")
    .fill("Synthetic content to verify the preview.");
  if (published.categories.length)
    await page.getByRole("button", { name: "Subir Categoria de QA" }).click();
  await page.getByLabel("Adicionar tecnologia").selectOption(id);
  await page.getByRole("button", { name: "Faixa de destaques" }).click();
  const initialFeatured =
    published.featured.length === 24
      ? published.featured.slice(0, -1)
      : published.featured;
  if (published.featured.length === 24) {
    await page
      .locator("form ol > li")
      .last()
      .getByRole("button", { name: /^Remover / })
      .click();
  }
  await page.getByLabel("Adicionar tecnologia").selectOption(id);
  const move = page.getByRole("button", { name: `Subir ${technology}` });
  if (initialFeatured.length) {
    await move.focus();
    await page.keyboard.press("Enter");
    await expect(move).toBeFocused();
  }

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  await page.screenshot({
    path: info.outputPath("catalogo-81-mobile-320-200.png"),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  const save = page.waitForResponse(
    (response) => response.url().endsWith(draft) && response.status() === 200
  );
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  const snapshot = await (await save).json();
  expect(snapshot.catalog.featured).toEqual(
    initialFeatured.length
      ? [...initialFeatured.slice(0, -1), id, initialFeatured.at(-1)]
      : [id]
  );
  expect(
    snapshot.catalog.categories.map(
      (category: { name: { en: string } }) => category.name.en
    )
  ).toContain("QA Category");
  await expect(page.getByRole("status")).toContainText(
    "Rascunho privado salvo"
  );
  await page.reload();
  await expect(
    page
      .getByLabel("Tecnologia para editar")
      .getByRole("option", { name: technology })
  ).toHaveCount(1);

  const wrongOrigin = await page.request.put(draft, {
    headers: { Origin: "https://example.invalid" },
    data: {},
  });
  expect(wrongOrigin.status()).toBe(403);
  await stale.getByLabel("Nova tecnologia").fill("Conflito sintético");
  await stale.getByRole("button", { name: "Criar tecnologia" }).click();
  await stale.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    stale.getByRole("alert").filter({ hasText: "Outra aba" })
  ).toContainText("Outra aba");
  await stale.close();

  const href = await page
    .getByRole("link", { name: "Prévia do catálogo" })
    .getAttribute("href");
  expect(href).toContain(snapshot.revision);
  const anonymous = await browser.newContext({ baseURL: adminQaOrigin });
  const publicPage = await anonymous.newPage();
  await publicPage.goto(href!);
  await expect(publicPage).toHaveURL(/\/admin$/);
  await publicPage.goto("/pt-br");
  await expect(publicPage.getByText(technology, { exact: true })).toHaveCount(
    0
  );
  await publicPage.locator("#skills").screenshot({
    path: info.outputPath("catalogo-81-antes-competencias.png"),
  });
  await publicPage
    .getByRole("region", { name: "Tecnologias com as quais trabalho" })
    .screenshot({ path: info.outputPath("catalogo-81-antes-faixa.png") });
  await anonymous.close();

  const preview = await page.goto(href!);
  expect(preview?.headers()["cache-control"]).toContain("private, no-store");
  await expect(
    page.getByRole("heading", { name: "Categoria de QA" })
  ).toBeVisible();
  const region = page.getByRole("region", {
    name: "Tecnologias com as quais trabalho",
  });
  await expect(
    region.getByRole("listitem").nth(snapshot.catalog.featured.indexOf(id))
  ).toHaveText(technology);
  await page.locator("#skills").screenshot({
    path: info.outputPath("catalogo-81-depois-competencias.png"),
  });
  await region.screenshot({
    path: info.outputPath("catalogo-81-depois-faixa.png"),
  });
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "QA Category" })
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Technologies I work with" })
  ).toContainText(technology);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: info.outputPath("catalogo-81-previa-mobile-en.png"),
  });

  const create = page.getByRole("button", { name: "Criar PR para revisão" });
  await expect(create).toBeDisabled();
  await page.getByRole("checkbox", { name: /Conferi a faixa/ }).check();
  const response = page.waitForResponse((res) => res.url().endsWith(publish));
  await create.click();
  const result = await (await response).json();
  expect(result).toMatchObject({
    status: "opened",
    draft: true,
    headSha: expect.stringMatching(/^[a-f0-9]{40}$/),
  });
  await expect(page.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();

  await page.getByRole("link", { name: "Voltar ao catálogo" }).click();
  await page.getByLabel("Tecnologia para editar").selectOption(id);
  await page
    .getByRole("checkbox", { name: "Arquivar sem remover dos usos existentes" })
    .check();
  await page.getByRole("button", { name: "Faixa de destaques" }).click();
  await expect(
    page.getByText(`${technology} (arquivada)`, { exact: true })
  ).toBeVisible();
  await page
    .getByRole("button", { name: `Remover ${technology} desta lista` })
    .click();
  await expect(
    page
      .getByLabel("Adicionar tecnologia")
      .getByRole("option", { name: technology })
  ).toHaveCount(0);
});
