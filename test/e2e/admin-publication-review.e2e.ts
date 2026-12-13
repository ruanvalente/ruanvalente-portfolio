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
import { PUBLICATION_ENDPOINT } from "../../lib/admin/draft/publication";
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

test("compares both languages side by side without opening a PR on entry or back", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const snapshot = await seedReview(page.request);
  const confirmations: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(PUBLICATION_ENDPOINT))
      confirmations.push(request.method());
  });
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
  await expect(cta).toHaveAccessibleDescription(
    /O PR será público; o site ainda não muda/
  );
  await expect(cta).toBeEnabled();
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
  expect(confirmations).toEqual([]);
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

test("opens a single draft PR after explicit desktop confirmation with the reviewed revision", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const snapshot = await seedReview(page.request);
  await page.setViewportSize({ width: 1440, height: 900 });
  await openEditor(page, false);
  const review = await openReview(page);
  const button = review.getByRole("button", { name: "Criar PR para revisão" });
  await expect(button).toBeEnabled();

  const confirmation = page.waitForResponse(
    (response) =>
      response.url().endsWith(PUBLICATION_ENDPOINT) &&
      response.request().method() === "POST"
  );
  await button.evaluate((node) => {
    if (!(node instanceof HTMLButtonElement))
      throw new Error("Expected the confirmation button");
    node.click();
    node.click();
  });
  const response = await confirmation;
  const result = await response.json();
  expect(result).toEqual({
    status: "opened",
    number: expect.any(Number),
    headSha: expect.stringMatching(/^[a-f0-9]{40}$/),
    draft: true,
  });
  expect(response.request().postDataJSON()).toEqual({
    revision: snapshot.revision,
    baseSha: snapshot.baseSha,
    confirmed: true,
  });
  const link = review.getByRole("link", {
    name: `Abrir PR #${result.number} no GitHub (nova aba)`,
  });
  await expect(link).toHaveAttribute(
    "href",
    new RegExp(`/pull/${result.number}$`)
  );
  await expect(
    review.getByText("PR aberto no GitHub. O site ainda não mudou.")
  ).toBeVisible();
  await expect(button).toBeDisabled();
  await page.screenshot({
    path: info.outputPath("publicacao-desktop-pr-criado.png"),
    fullPage: true,
  });

  const repeated = await page.request.post(PUBLICATION_ENDPOINT, {
    data: response.request().postDataJSON(),
    headers: { Origin: adminQaOrigin },
  });
  expect(await repeated.json()).toEqual(result);
  await clearDraft(page.request);
});

test("retries a temporary GitHub failure on mobile without changing the reviewed content", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const { revision, baseSha, content } = await seedReview(page.request);
  content.experiences[0].translations.en.title =
    "Fixture: primeiro envio indisponível";
  await write(page.request, { operation: "save", revision, baseSha, content });
  await page.setViewportSize({ width: 390, height: 844 });
  await openEditor(page, true);
  const review = await openReview(page);
  const button = review.getByRole("button", { name: "Criar PR para revisão" });
  await expect(button).toBeEnabled();
  await button.focus();
  await page.keyboard.press("Enter");
  const error = review.getByRole("alert");
  await expect(error).toContainText("O GitHub não confirmou o PR.");
  await expect(error).toBeFocused();
  await expect(review.getByRole("link", { name: /Abrir PR #/ })).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("publicacao-mobile-tentar-novamente.png"),
    fullPage: true,
  });

  await button.click();
  await expect(review.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320);
  await page.screenshot({
    path: info.outputPath("publicacao-mobile-320-texto-200.png"),
    fullPage: true,
  });
  await clearDraft(page.request);
});

async function openCodexFixture(page: Page, mobile: boolean, title: string) {
  const { revision, baseSha, content } = await seedReview(page.request);
  content.experiences[0].translations.en.title = title;
  await write(page.request, { operation: "save", revision, baseSha, content });
  await openEditor(page, mobile);
  const review = await openReview(page);
  await review.getByRole("button", { name: "Criar PR para revisão" }).click();
  const panel = review.getByRole("region", { name: "Revisão do Codex" });
  await expect(panel).toBeVisible();
  return { panel, review };
}

test("reads the automatic review for its current head and drops a result after the head moves", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  const { panel, review } = await openCodexFixture(
    page,
    false,
    "Fixture: Codex automático"
  );

  await expect(panel.getByText("Ready for review")).toBeVisible();
  await expect(review.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();
  await panel.screenshot({
    path: info.outputPath("codex-desktop-ready-for-review.png"),
  });

  const refresh = panel.getByRole("button", {
    name: "Atualizar status da revisão",
  });
  await refresh.focus();
  await page.keyboard.press("Enter");
  await expect(panel.getByText("Revisão do Codex em andamento")).toBeVisible();
  await expect(panel.getByText("@codex review", { exact: false })).toHaveCount(
    0
  );

  await refresh.click();
  await expect(
    panel.getByText("Revisão do Codex concluída sem pendências")
  ).toBeVisible();
  await expect(
    panel.getByRole("link", { name: /Ver evidência/ })
  ).toHaveAttribute("href", /#issuecomment-8001$/);
  await panel.screenshot({
    path: info.outputPath("codex-desktop-mesmo-commit.png"),
  });

  await refresh.click();
  await expect(panel.getByText(/O commit mudou/)).toBeVisible();
  await expect(panel.getByText(/concluída sem pendências/)).toHaveCount(0);
  await expect(panel.getByText("e".repeat(40), { exact: true })).toBeVisible();
  await expect(panel.getByRole("link", { name: /Ver evidência/ })).toHaveCount(
    0
  );
  await panel.screenshot({
    path: info.outputPath("codex-desktop-commit-alterado.png"),
  });
  await clearDraft(page.request);
});

test("shows the manual fallback on mobile without sending a comment or suggesting a duplicate", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 390, height: 844 });
  const { panel } = await openCodexFixture(page, true, "Fixture: Codex manual");
  const methods: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/review"))
      methods.push(request.method());
  });
  const refresh = panel.getByRole("button", {
    name: "Atualizar status da revisão",
  });
  await refresh.click();
  await expect(panel.getByText("Aguardando o início da revisão")).toBeVisible();
  await expect(panel.locator("pre")).toContainText(
    /@codex review\s+Commit: [a-f0-9]{40}/
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320);
  await panel.screenshot({
    path: info.outputPath("codex-mobile-pedido-manual.png"),
  });

  await refresh.click();
  await expect(panel.getByText("Pedido manual enviado")).toBeVisible();
  await expect(panel.getByText(/Não envie outro pedido/)).toBeVisible();
  await expect(panel.locator("pre")).toHaveCount(0);
  await expect(
    panel.getByRole("link", { name: /Ver evidência/ })
  ).toHaveAttribute("href", /#issuecomment-8002$/);
  await refresh.click();
  await expect(
    panel.getByText("Não foi possível confirmar a revisão do Codex.")
  ).toBeVisible();
  await expect(
    panel.getByRole("link", { name: /Ver evidência/ })
  ).toHaveAttribute("href", /#issuecomment-8003$/);
  expect(methods).toEqual(["GET", "GET", "GET"]);
  await clearDraft(page.request);
});

async function seedPublicationStatus(page: Page, state: string) {
  const initial = await seedReview(page.request);
  initial.content.experiences[0].translations.en.title = `Fixture: Status ${state}`;
  const saved = await write(page.request, {
    operation: "save",
    baseSha: initial.baseSha,
    revision: initial.revision,
    content: initial.content,
  });
  const result = await page.request.post(PUBLICATION_ENDPOINT, {
    data: { revision: saved.revision, baseSha: saved.baseSha, confirmed: true },
    headers: { Origin: adminQaOrigin },
  });
  expect(result.status()).toBe(200);
  const pull = await result.json();
  expect(pull).not.toHaveProperty("historyPending");
  return { number: pull.number as number, saved };
}

test("tracks CI and Codex independently, confirms manual merge is pending and lists the private history", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const { number, saved } = await seedPublicationStatus(page, "CI Passou");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/publicacoes");
  const history = page.getByRole("list", { name: "Histórico de publicações" });
  const link = history.getByRole("link", { name: `Acompanhar PR #${number}` });
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Acompanhar PR" })
  ).toBeVisible();
  await expect(page.getByText("CI passou", { exact: true })).toBeVisible();
  await expect(page.getByText("Codex em revisão")).toBeVisible();
  await expect(
    page.getByText("Aguardando revisão humana e merge no GitHub")
  ).toBeVisible();
  await expect(page.getByText(/O site segue na versão anterior/)).toBeVisible();
  await expect(page.getByText("@codex review", { exact: false })).toHaveCount(
    0
  );
  await page.screenshot({
    path: info.outputPath("status-desktop-ci-e-codex.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: info.outputPath("status-mobile-ci-e-codex.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320);
  const refresh = page.getByRole("button", { name: "Atualizar status" });
  await refresh.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Codex sem pendências")).toBeVisible();
  await expect(page.getByText(/O site segue na versão anterior/)).toBeVisible();
  const now = (await (
    await page.request.get(DRAFT_ENDPOINT)
  ).json()) as DraftSnapshot;
  expect(now.revision).toBe(saved.revision);
  await clearDraft(page.request);
});

test("distinguishes a failed CI, failed deploy, wrong SHA and exact SHA serving Production", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [state, detail] of [
    ["CI Falhou", "CI falhou ou foi interrompida"],
    ["Deploy Falhou", "Deploy de produção falhou"],
    ["SHA incorreto", "Sem confirmação da Vercel"],
    ["Publicado", "O site está servindo a versão deste PR em produção."],
  ] as const) {
    const { number } = await seedPublicationStatus(page, state);
    await page.goto(`/admin/publicacoes/${number}`);
    await expect(page.getByText(detail, { exact: true })).toBeVisible();
    await expect(page.getByText("Publicado", { exact: true })).toHaveCount(
      state === "Publicado" ? 1 : 0
    );
    if (state === "Deploy Falhou" || state === "Publicado") {
      await page.screenshot({
        path: info.outputPath(`status-${state.replaceAll(" ", "-")}.png`),
        fullPage: true,
      });
    }
  }
  await clearDraft(page.request);
});

test("does not expose details or private history without the owner session", async ({
  page,
}) => {
  for (const path of ["/admin/publicacoes", "/admin/publicacoes/7010"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText("Histórico de publicações")).toHaveCount(0);
    await expect(page.getByText("Acompanhar PR")).toHaveCount(0);
  }
});
