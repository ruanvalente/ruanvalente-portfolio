import { expect, test } from "@playwright/test";
import { DRAFT_ENDPOINT } from "../../lib/admin/draft/contract";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture as signIn } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

test("does not expose the draft endpoint without an owner session", async ({
  request,
}) => {
  const response = await request.get(DRAFT_ENDPOINT);
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
  expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(await response.json()).toEqual({ error: "unauthorized" });

  const mutation = await request.put(DRAFT_ENDPOINT, {
    headers: { Origin: adminQaOrigin },
    data: { operation: "discard" },
  });
  expect(mutation.status()).toBe(401);
});

test("keeps the first save across tabs and sessions without publishing", async ({
  page,
  context,
}, info) => {
  await signIn(context);
  const wrongOrigin = await context.request.put(DRAFT_ENDPOINT, {
    data: { operation: "discard" },
  });
  expect(wrongOrigin.status()).toBe(403);
  const tooLarge = await context.request.put(DRAFT_ENDPOINT, {
    headers: { Origin: adminQaOrigin, "Content-Type": "application/json" },
    data: JSON.stringify({ content: "a".repeat(65_536) }),
  });
  expect(tooLarge.status()).toBe(400);

  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/admin");
    await tab.getByRole("button", { name: "Abrir rascunho" }).click();
    await expect(
      tab.getByRole("status", { name: "Estado do rascunho" })
    ).toHaveText("Sem rascunho salvo");
  }

  const field = "Cargo (PT-BR)";
  const confirmed = "Cargo sintético aprovado na aba A";
  const unsaved = "Texto não gravado da aba B";
  await page.getByLabel(field, { exact: true }).fill(confirmed);
  await page.getByRole("radio", { name: /^EN / }).check();
  await page.getByLabel("Cargo (EN)", { exact: true }).fill("");
  await expect(
    page.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Alterações não salvas");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    page.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Rascunho salvo");

  await other.getByLabel(field, { exact: true }).fill(unsaved);
  await other.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    other.getByRole("alert").filter({ hasText: "Outra aba salvou" })
  ).toBeVisible();
  await expect(other.getByLabel(field, { exact: true })).toHaveValue(unsaved);
  await other.setViewportSize({ width: 390, height: 844 });
  await other.getByRole("button", { name: "Editar Compass UOL" }).click();
  await other.screenshot({
    path: info.outputPath("conflito-duas-abas.png"),
    fullPage: true,
  });

  await other.getByRole("button", { name: "Carregar versão salva" }).click();
  await expect(other.getByLabel(field, { exact: true })).toHaveValue(confirmed);
  await other.getByRole("radio", { name: /^EN / }).check();
  await expect(other.getByLabel("Cargo (EN)", { exact: true })).toHaveValue("");

  await other
    .getByLabel("Cargo (EN)", { exact: true })
    .fill("Fixture: storage unavailable");
  await other.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    other.getByRole("alert").filter({ hasText: "Não foi possível acessar" })
  ).toBeVisible();
  await expect(
    other.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Alterações não salvas");

  await page.getByRole("button", { name: "Conta de Ruan Valente" }).click();
  await page.getByRole("menuitem", { name: "Sair", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Entrar com GitHub" })
  ).toBeVisible();
  expect((await context.request.get(DRAFT_ENDPOINT)).status()).toBe(401);
  await signIn(context);
  await page.reload();
  await page.getByRole("button", { name: "Abrir rascunho" }).click();
  await expect(page.getByLabel(field, { exact: true })).toHaveValue(confirmed);
  await page.getByRole("radio", { name: /^EN / }).check();
  await expect(page.getByLabel("Cargo (EN)", { exact: true })).toHaveValue("");
  await page.getByRole("radio", { name: /^PT-BR / }).check();
  await page.screenshot({
    path: info.outputPath("rascunho-confirmado.png"),
    fullPage: true,
  });

  const publicPage = await context.newPage();
  for (const route of ["/", "/pt-br"]) {
    const response = await publicPage.goto(route);
    expect(response?.ok()).toBe(true);
    await expect(publicPage.locator("main")).not.toContainText(confirmed);
  }

  await page.getByRole("button", { name: "Descartar rascunho" }).click();
  await page.getByRole("button", { name: "Confirmar descarte" }).click();
  await expect(
    page.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Sem rascunho salvo");
  await expect(page.getByLabel(field, { exact: true })).not.toHaveValue(
    confirmed
  );
  await other.getByRole("radio", { name: /^PT-BR / }).check();
  await expect(other.getByLabel(field, { exact: true })).toHaveValue(confirmed);
  await other.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    other.getByRole("alert").filter({ hasText: "Outra aba salvou" })
  ).toBeVisible();
});
