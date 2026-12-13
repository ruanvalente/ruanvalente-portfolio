import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

import {
  DRAFT_BASE_HEADER,
  DRAFT_ENDPOINT,
  type DraftSnapshot,
  type DraftWrite,
} from "../../lib/admin/draft/contract";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const titlePt = "Engenheiro Frontend Horizonte QA";
const titleEn = "Frontend Engineer Horizonte QA";

async function write(api: APIRequestContext, data: DraftWrite) {
  const response = await api.put(DRAFT_ENDPOINT, {
    data,
    headers: { Origin: adminQaOrigin },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()) as DraftSnapshot;
}

async function clearDraft(api: APIRequestContext) {
  const response = await api.get(DRAFT_ENDPOINT);
  expect(response.ok()).toBe(true);
  const snapshot = (await response.json()) as DraftSnapshot;
  if (!snapshot.persisted) return snapshot;
  const { baseSha, revision } = snapshot;
  return write(api, { operation: "discard", baseSha, revision });
}

async function seedReview(api: APIRequestContext, partial = false) {
  const { content, baseSha, revision } = await clearDraft(api);
  const { translations } = content.experiences[0];
  translations["pt-BR"].title = titlePt;
  translations.en.title = titleEn;
  translations.en.description = partial ? "" : "English draft copy for review.";
  translations["pt-BR"].description = partial
    ? `Descrição sintética para conferir texto longo. ${"superpalavra".repeat(14)}`
    : "Descrição sintética para conferir o antes e depois.";
  return write(api, { operation: "save", baseSha, revision, content });
}

async function openEditor(page: Page, mobile: boolean) {
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir rascunho" }).click();
  const editor = page.getByRole("region", { name: "Editar experiência" });
  if (mobile)
    await page.getByRole("button", { name: "Editar Compass UOL" }).click();
  await expect(editor).toBeVisible();
  return editor;
}

async function openReview(page: Page) {
  await page.getByRole("button", { name: "Prévia", exact: true }).click();
  await page.getByRole("button", { name: "Revisar publicação" }).focus();
  await page.keyboard.press("Enter");
  return page.getByRole("region", { name: "Revisar publicação" });
}

test("compares both languages side by side and warns before the disconnected publication action", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const snapshot = await seedReview(page.request);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  const editor = await openEditor(page, false);
  const review = await openReview(page);
  await expect(review.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(editor).toBeHidden();
  await expect(review.getByText("1 alteração", { exact: true })).toBeVisible();
  await expect(review.getByText(/Idiomas afetados: PT-BR e EN/)).toBeVisible();
  await expect(
    review.getByText(snapshot.revision!.slice(0, 8), { exact: false })
  ).toBeVisible();

  const oldTitle = review.getByText("Desenvolvedor Frontend Pleno", {
    exact: true,
  });
  const nextTitle = review.getByText(titlePt, { exact: true });
  await expect(oldTitle).toBeVisible();
  await expect(nextTitle).toBeVisible();
  await expect(review.getByText(titleEn, { exact: true })).toHaveAttribute(
    "lang",
    "en"
  );
  const before = (await oldTitle.boundingBox())!;
  const after = (await nextTitle.boundingBox())!;
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.y).toBeCloseTo(before.y, 0);

  const cta = review.getByRole("button", { name: "Criar PR para revisão" });
  await expect(
    review.getByText("A criação de PR será habilitada na próxima etapa.")
  ).toBeVisible();
  await expect(cta).toHaveAccessibleDescription(
    /O PR será público; o site ainda não muda/
  );
  await expect(cta).toBeDisabled();
  await page.screenshot({
    path: info.outputPath("revisao-desktop-valida.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: info.outputPath("revisao-mobile-valida.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });

  await review
    .getByRole("button", { name: "Voltar à edição", exact: true })
    .click();
  await expect(
    editor.getByRole("button", { name: "Prévia", exact: true })
  ).toBeFocused();
  await expect(editor.getByLabel("Cargo (PT-BR)")).toHaveValue(titlePt);
  await clearDraft(page.request);
});

test("stacks the comparisons, keeps long text accessible and blocks incomplete or unsaved drafts on mobile", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await seedReview(page.request, true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  const editor = await openEditor(page, true);
  const review = await openReview(page);

  await expect(
    review.getByText("Compass UOL · EN", { exact: true })
  ).toBeVisible();
  await expect(
    review.getByText("Complete as traduções pendentes antes de continuar.")
  ).toBeVisible();
  await expect(
    review.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  const before = (await review
    .getByText("Desenvolvedor Frontend Pleno", { exact: true })
    .boundingBox())!;
  const after = (await review
    .getByText(titlePt, { exact: true })
    .boundingBox())!;
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeGreaterThan(before.y);
  await page.screenshot({
    path: info.outputPath("revisao-mobile-en-pendente.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({
    path: info.outputPath("revisao-desktop-en-pendente.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect
    .poll(() =>
      review.evaluate((node) => {
        const contentFits = document.documentElement.scrollWidth <= innerWidth;
        return (
          contentFits &&
          Array.from(node.querySelectorAll("dd, button")).every(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.getBoundingClientRect().right <= innerWidth
          )
        );
      })
    )
    .toBe(true);
  await page.screenshot({
    path: info.outputPath("revisao-mobile-320-200.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  const field = editor.getByLabel("Cargo (PT-BR)");
  await field.fill("Edição local não salva");
  await openReview(page);
  await expect(review.getByText(/Salve as alterações/)).toBeVisible();
  await expect(
    review.getByText("Edição local não salva", { exact: true })
  ).toHaveCount(0);
  await review
    .getByRole("button", { name: "Voltar à edição", exact: true })
    .click();
  await expect(field).toHaveValue("Edição local não salva");
  await clearDraft(page.request);
});

test("blocks a changed deployed base, focuses the warning and returns without overwriting the saved draft", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const snap = await seedReview(page.request);
  await page.setViewportSize({ width: 390, height: 844 });
  const editor = await openEditor(page, true);

  await page.route(`**${DRAFT_ENDPOINT}`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), [DRAFT_BASE_HEADER]: "b".repeat(40) },
    });
  });
  const review = await openReview(page);
  const alert = review.getByRole("alert");
  await expect(alert).toHaveText(/A versão publicada mudou/);
  await expect(alert).toBeFocused();
  await expect(
    review.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  await page.screenshot({
    path: info.outputPath("revisao-mobile-base-alterada.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({
    path: info.outputPath("revisao-desktop-base-alterada.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });

  await review
    .getByRole("button", { name: "Voltar à edição", exact: true })
    .click();
  await expect(editor.getByLabel("Cargo (PT-BR)")).toHaveValue(titlePt);
  const current = (await (
    await page.request.get(DRAFT_ENDPOINT)
  ).json()) as DraftSnapshot;
  expect(current.revision).toBe(snap.revision);
  await clearDraft(page.request);
});

test("does not compare a new draft base to public data rendered before a deploy", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const original = await seedReview(page.request);
  await page.setViewportSize({ width: 390, height: 844 });
  const newBase = "b".repeat(40);

  await page.route(`**${DRAFT_ENDPOINT}`, async (route) => {
    const response = await route.fetch();
    const draft = (await response.json()) as DraftSnapshot;
    await route.fulfill({
      response,
      json: { ...draft, baseSha: newBase },
      headers: { ...response.headers(), [DRAFT_BASE_HEADER]: newBase },
    });
  });
  const editor = await openEditor(page, true);
  const review = await openReview(page);
  const alert = review.getByRole("alert");
  await expect(alert).toHaveText(/recarregue o painel/);
  await expect(alert).toBeFocused();
  await expect(
    review.getByRole("list", { name: "Alterações em experiências" })
  ).toHaveCount(0);
  await expect(
    review.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  await page.screenshot({
    path: info.outputPath("revisao-mobile-aba-desatualizada.png"),
    fullPage: true,
  });

  await review
    .getByRole("button", { name: "Voltar à edição", exact: true })
    .click();
  await expect(editor.getByLabel("Cargo (PT-BR)")).toHaveValue(titlePt);
  const persisted = (await (
    await page.request.get(DRAFT_ENDPOINT)
  ).json()) as DraftSnapshot;
  expect(persisted.revision).toBe(original.revision);
  expect(persisted.baseSha).toBe(original.baseSha);
  await clearDraft(page.request);
});
