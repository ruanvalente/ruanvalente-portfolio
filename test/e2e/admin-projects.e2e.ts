import { expect, test } from "@playwright/test";

import publishedProjects from "../../content/projects.json";
import technologies from "../../content/technologies.json";
import { projectLimits } from "../../lib/project-catalog";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const draft = "/api/admin/drafts/projects";
const publish = "/api/admin/publish/projects";
const pt = "Projeto sintético QA 82";
const en = "Synthetic project QA 82";

test("edits, orders and previews bilingual projects without changing the public Home", async ({
  page,
  context,
  browser,
}, info) => {
  test.setTimeout(60_000);
  await page.goto("/admin/projetos");
  await expect(page).toHaveURL(/\/admin$/);
  const denied = await page.request.put(draft, {
    data: {},
    headers: { Origin: adminQaOrigin },
  });
  expect(denied.status()).toBe(401);
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir menu do painel" }).click();
  await page.getByRole("link", { name: "Projetos", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Projetos", exact: true })
  ).toBeVisible();
  const select = page.getByLabel("Projeto selecionado");
  if (publishedProjects.featured.length >= projectLimits.featured) {
    await select.selectOption(publishedProjects.featured.at(-1)!);
    await page.getByRole("button", { name: "Desafixar destaque" }).click();
  }
  if (publishedProjects.projects.length < projectLimits.projects) {
    await page.getByRole("button", { name: "Novo projeto" }).click();
  } else {
    const nonFeatured = publishedProjects.projects.find(
      ({ id }) => !publishedProjects.featured.includes(id)
    )!;
    await select.selectOption(nonFeatured.id);
    await page
      .getByRole("checkbox", { name: "Ocultar no portfólio" })
      .uncheck();
  }
  const id = await select.inputValue();
  await page.getByLabel("Título (PT-BR)").fill(pt);
  await page
    .getByLabel("Descrição (PT-BR)")
    .fill("Descrição fictícia do fluxo revisado.");
  await page.getByLabel("Categoria do projeto").selectOption("ai");
  const technology = technologies.items.find(({ archived }) => !archived);
  const tech = page.getByLabel("Tecnologias do projeto", { exact: true });
  if (
    technology &&
    (await tech
      .getByRole("option", { name: technology.name, exact: true })
      .count())
  ) {
    await tech.selectOption(technology.id);
  }

  const addLink = page.getByRole("button", { name: "Adicionar link" });
  if (!(await addLink.isEnabled()))
    await page.getByRole("button", { name: "Remover link 1" }).click();
  await addLink.click();
  const link = page.getByRole("textbox", { name: /^URL do link/ }).last();
  const save = page.getByRole("button", { name: "Salvar rascunho" });
  await link.fill("http://example.com/qa");
  await save.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Use um link HTTPS" })
  ).toBeVisible();
  await page
    .getByLabel(/^Tipo do link/)
    .last()
    .selectOption("demo");
  await link.fill("https://example.com/qa");

  await page.getByRole("radio", { name: /^EN/ }).check();
  await page.getByLabel("Título (EN)").fill(en);
  await page
    .getByLabel("Descrição (EN)")
    .fill("Synthetic bilingual editorial content.");
  await page.getByLabel("Modelo de destaque").selectOption("ninho");
  await page.getByRole("button", { name: "Fixar como destaque" }).click();
  const move = page.getByRole("button", { name: `Subir ${pt}` });
  if (await move.isEnabled()) {
    await move.focus();
    await page.keyboard.press("Enter");
    if (await move.isEnabled()) await expect(move).toBeFocused();
  }

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  await page.screenshot({
    path: info.outputPath("projects-82-editor-mobile-320-texto-200.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .locator("style")
    .filter({ hasText: "html { font-size: 200% !important; }" })
    .evaluateAll((nodes) => nodes.forEach((node) => node.remove()));
  await page.screenshot({
    path: info.outputPath("projects-82-editor-desktop.png"),
    fullPage: true,
  });
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith(draft) && response.request().method() === "PUT"
  );
  await save.click();
  const response = await saved;
  expect(response.status()).toBe(200);
  const snapshot = await response.json();
  expect(
    snapshot.catalog.projects.find(
      (project: { id: string }) => project.id === id
    )
  ).toMatchObject({
    id,
    domain: "ai",
    mock: "ninho",
    translations: { en: { title: en }, "pt-BR": { title: pt } },
  });
  expect(snapshot.catalog.featured).toContain(id);
  await expect(
    page.getByText("Rascunho privado salvo. O site não mudou.")
  ).toBeVisible();
  const preview = await page
    .getByRole("link", { name: "Prévia dos projetos" })
    .getAttribute("href");
  expect(preview).toContain(snapshot.revision);

  const anonymous = await browser.newContext({ baseURL: adminQaOrigin });
  const visitor = await anonymous.newPage();
  await visitor.goto(preview!);
  await expect(visitor).toHaveURL(/\/admin$/);
  for (const [route, title] of [
    ["/", en],
    ["/pt-br", pt],
  ]) {
    await visitor.goto(route);
    await expect(visitor.getByText(title, { exact: true })).toHaveCount(0);
  }
  await anonymous.close();

  const privateResponse = await page.goto(preview!);
  expect(privateResponse?.headers()["cache-control"]).toContain(
    "private, no-store"
  );
  expect(privateResponse?.headers()["x-robots-tag"]).toContain("noindex");
  const highlight = page.locator(`#showcase-${id}`);
  await expect(highlight.getByRole("heading", { name: pt })).toBeVisible();
  await expect(
    highlight.getByRole("link", { name: /demonstração/i }).last()
  ).toHaveAttribute("href", "https://example.com/qa");
  const filters = page.locator("#projects");
  const ai = filters.getByRole("button", { name: "IA e agentes" });
  await ai.focus();
  await page.keyboard.press("Enter");
  await expect(ai).toHaveAttribute("aria-pressed", "true");
  await expect(ai).toBeFocused();
  await expect(
    filters.getByRole("link", { name: new RegExp(pt) })
  ).toHaveAttribute("href", `#showcase-${id}`);
  await highlight.screenshot({
    path: info.outputPath("projects-82-destaque-desktop-ptbr.png"),
  });
  await filters.screenshot({
    path: info.outputPath("projects-82-filtro-desktop-ptbr.png"),
  });

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(highlight.getByRole("heading", { name: en })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await highlight.screenshot({
    path: info.outputPath("projects-82-destaque-mobile-en.png"),
  });

  const create = page.getByRole("button", { name: "Criar PR para revisão" });
  await expect(create).toBeDisabled();
  await page.getByRole("checkbox", { name: /Conferi o catálogo/ }).check();
  const published = page.waitForResponse((reply) =>
    reply.url().endsWith(publish)
  );
  await create.click();
  expect(await (await published).json()).toMatchObject({
    status: "opened",
    draft: true,
  });
  await expect(page.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();

  await page.getByRole("link", { name: "Voltar aos projetos" }).click();
  await select.selectOption(id);
  await page.getByRole("button", { name: "Desafixar destaque" }).click();
  await page.getByRole("checkbox", { name: "Ocultar no portfólio" }).check();
  await save.click();
  await page.getByRole("link", { name: "Prévia dos projetos" }).click();
  await expect(
    page.getByRole("heading", { name: "Prévia privada de projetos" })
  ).toBeVisible();
  await expect(page.getByText(pt, { exact: true })).toHaveCount(0);
  await page.goto(preview!);
  await expect(page.getByRole("status")).toContainText(
    "Esta revisão não está disponível"
  );
});
