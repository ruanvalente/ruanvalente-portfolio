import publishedCatalog from "../../content/technologies.json";
import { expect, test } from "@playwright/test";

import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const company = "Estúdio Horizonte QA";
const role = "Engenheiro Frontend QA";
const englishRole = "Frontend Engineer QA";

test("creates, edits, reorders, hides and removes draft experiences without changing the site", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/experiencias");
  const open = page.getByRole("button", { name: "Abrir rascunho" });
  const status = page.getByRole("status", { name: "Estado do rascunho" });
  await open.click();
  await expect(status).toHaveText("Sem rascunho salvo");
  await expect(
    page.getByText("Publicado", { exact: true }).first()
  ).toBeVisible();

  const newButton = page.getByRole("button", { name: "Nova experiência" });
  await newButton.click();
  const editorTitle = page.getByRole("heading", { name: "Editar experiência" });
  await expect(editorTitle).toBeFocused();
  const save = page.getByRole("button", {
    name: "Salvar rascunho",
    exact: true,
  });
  const companyField = page.getByRole("textbox", { name: "Empresa" });
  await save.click();
  await expect(companyField).toBeFocused();
  await expect(companyField).toHaveAccessibleDescription(
    "Erro: Informe a empresa."
  );

  await companyField.fill(company);
  await page.getByLabel("Mês inicial", { exact: true }).fill("2024-01");
  await page.getByLabel("Mês final", { exact: true }).fill("2026-04");
  await page.getByLabel("Cargo (PT-BR)", { exact: true }).fill(role);
  await page
    .getByLabel("Descrição (PT-BR)", { exact: true })
    .fill("Descrição fictícia para validar a edição bilíngue.");
  const tech = page.getByLabel("Tecnologias", { exact: true });
  const activeTechnologies = publishedCatalog.items.filter(
    ({ archived }) => !archived
  );
  const selectedTechnologies = activeTechnologies.slice(0, 2);
  const names = selectedTechnologies.map((item) =>
    "ptBr" in item ? item.ptBr : item.name
  );
  for (const item of selectedTechnologies) await tech.selectOption(item.id);
  await expect(
    page.getByText("Tradução pendente. Ainda não está pronta para publicar.")
  ).toBeVisible();
  await save.click();
  await expect(status).toHaveText("Rascunho salvo");
  for (const name of names) {
    await expect(
      page.getByRole("button", {
        name: `Remover ${name} desta lista`,
        exact: true,
      })
    ).toBeVisible();
  }
  await page.screenshot({
    path: info.outputPath("editor-pt-br-desktop.png"),
    fullPage: true,
  });

  await page.getByRole("radio", { name: "EN Pendente" }).check();
  await page.getByLabel("Cargo (EN)", { exact: true }).fill(englishRole);
  await page
    .getByLabel("Descrição (EN)", { exact: true })
    .fill("Synthetic text for QA.");
  const visibilityCheckbox = page.getByLabel(
    "Ocultar esta experiência na próxima publicação"
  );
  await visibilityCheckbox.check();
  await expect(page.getByRole("radio", { name: "EN Completa" })).toBeChecked();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Prévia" })).toBeEnabled();
  await page.screenshot({
    path: info.outputPath("editor-en-mobile.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Voltar" }).click();
  await expect(newButton).toBeFocused();
  await expect(editorTitle).toBeHidden();

  const order = page.getByRole("button", { name: "Ordenar" });
  await order.click();
  const move = page.getByRole("button", {
    name: `Mover para cima: ${company}`,
  });
  await move.focus();
  await page.keyboard.press("Enter");
  await expect(move).toBeFocused();
  await expect(
    page.getByText("Experiência movida para a posição 4 de 5.")
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Experiência movida para a posição 3 de 5.")
  ).toBeVisible();
  await order.click();
  const saveList = page.getByRole("button", {
    name: "Salvar alterações da lista",
  });
  await saveList.click();
  await expect(status).toHaveText("Rascunho salvo");

  await page.reload();
  await open.click();
  const entry = page
    .getByRole("region", { name: "5 experiências" })
    .getByRole("listitem")
    .nth(2);
  await expect(entry).toContainText(company);
  await expect(entry).toContainText("Rascunho");
  await expect(entry).toContainText("Oculta no rascunho");
  await page.screenshot({
    path: info.outputPath("lista-mobile-390.png"),
    fullPage: true,
  });

  const edit = page.getByRole("button", { name: `Editar ${company}` });
  await edit.click();
  await expect(editorTitle).toBeFocused();
  await expect(page.getByLabel("Mês final", { exact: true })).toHaveValue(
    "2026-04"
  );
  for (const name of names) {
    await expect(
      page.getByRole("button", {
        name: `Remover ${name} desta lista`,
        exact: true,
      })
    ).toBeVisible();
  }
  await expect(visibilityCheckbox).toBeChecked();
  await page.getByRole("radio", { name: "EN Completa" }).check();
  await expect(page.getByLabel("Cargo (EN)", { exact: true })).toHaveValue(
    englishRole
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  const english = page.getByRole("radio", { name: "EN Completa" });
  await english.focus();
  for (let step = 0; step < 3; step++) await page.keyboard.press("Tab");
  if (activeTechnologies.length > selectedTechnologies.length) {
    await expect(tech).toBeFocused();
    await expect(tech).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
  } else {
    await expect(tech).toBeDisabled();
  }

  if (selectedTechnologies.length) {
    const firstAction =
      selectedTechnologies.length > 1
        ? `Descer ${names[0]}`
        : `Remover ${names[0]} desta lista`;
    await expect(
      page.getByRole("button", { name: firstAction, exact: true })
    ).toBeFocused();
  } else {
    await expect(visibilityCheckbox).toBeFocused();
  }
  await save.focus();
  await expect(save).toBeInViewport({ ratio: 1 });
  const fits = await page
    .getByRole("region", { name: "Editar experiência" })
    .evaluate((element) => {
      const controls = Array.from(
        element.querySelectorAll("input, textarea, select, button")
      );
      return (
        controls.every(
          (control) =>
            control.getBoundingClientRect().right <= window.innerWidth
        ) && document.documentElement.scrollWidth <= window.innerWidth
      );
    });
  expect(fits).toBe(true);
  await page.screenshot({
    path: info.outputPath("editor-mobile-320-200.png"),
    fullPage: true,
  });

  const remove = page.getByRole("button", { name: "Remover do rascunho" });
  const cancel = page.getByRole("button", { name: "Cancelar" });
  await remove.click();
  await expect(cancel).toBeFocused();
  await cancel.click();
  await expect(remove).toBeFocused();
  await remove.click();
  await page.getByRole("button", { name: "Confirmar remoção" }).click();
  await expect(
    page.getByRole("heading", { name: "4 experiências", exact: true })
  ).toBeFocused();
  await expect(edit).toHaveCount(0);
  await saveList.click();
  await expect(status).toHaveText("Rascunho salvo");
  await page.reload();
  await open.click();
  await expect(edit).toHaveCount(0);

  const publicPage = await context.newPage();
  await publicPage.goto("/pt-br");
  await expect(publicPage.locator("main")).not.toContainText(company);
  await expect(publicPage.locator("main")).toContainText("Compass UOL");

  await page.getByRole("button", { name: "Descartar rascunho" }).click();
  await page.getByRole("button", { name: "Confirmar descarte" }).click();
  await expect(status).toHaveText("Sem rascunho salvo");
});
