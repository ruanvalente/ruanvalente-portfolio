import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

import {
  DRAFT_ENDPOINT,
  type DraftSnapshot,
  type DraftWrite,
} from "../../lib/admin/draft/contract";
import { experiencePreviewHref } from "../../lib/admin/draft/preview";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const ptTitle = "Engenheiro Frontend Aurora QA";
const enTitle = "Frontend Engineer Aurora QA";
const publishedPtTitle = "Desenvolvedor Frontend Pleno";
const publishedEnTitle = "Mid-level Frontend Developer";
const hiddenCompany = "Empresa privada Aurora QA";
const previewTitle = "Prévia privada de experiências";

async function putDraft(api: APIRequestContext, data: DraftWrite) {
  const response = await api.put(DRAFT_ENDPOINT, {
    data,
    headers: { Origin: adminQaOrigin },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()) as DraftSnapshot;
}

async function baseline(api: APIRequestContext) {
  const response = await api.get(DRAFT_ENDPOINT);
  expect(response.ok()).toBe(true);
  const snapshot = (await response.json()) as DraftSnapshot;
  if (!snapshot.persisted) return snapshot;
  return putDraft(api, {
    operation: "discard",
    revision: snapshot.revision,
    baseSha: snapshot.baseSha,
  });
}

async function saveFixture(api: APIRequestContext) {
  const snapshot = await baseline(api);
  const first = snapshot.content.experiences[0];
  first.translations.en = {
    title: enTitle,
    description: "Synthetic content in English for editorial QA.",
  };
  first.translations["pt-BR"] = {
    title: ptTitle,
    description: "Conteúdo fictício para conferir o portfólio em português.",
  };
  const incomplete = snapshot.content.experiences[1];
  incomplete.translations.en.description = "";
  const hidden = snapshot.content.experiences[2];
  hidden.company = hiddenCompany;
  hidden.hidden = true;
  return putDraft(api, {
    operation: "save",
    revision: snapshot.revision,
    baseSha: snapshot.baseSha,
    content: snapshot.content,
  });
}

function previewFrame(page: Page) {
  return page.frameLocator(`iframe[title="${previewTitle}"]`);
}

async function openWorkspace(page: Page) {
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir rascunho" }).click();
}

test("uses real portfolio cards for both languages, widths and themes without changing the public content", async ({
  browser,
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await saveFixture(page.request);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await openWorkspace(page);
  const editor = page.getByRole("region", { name: "Editar experiência" });
  const preview = page.getByRole("region", { name: "Prévia", exact: true });
  const open = editor.getByRole("button", { name: "Prévia", exact: true });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(preview.getByRole("heading", { name: "Prévia" })).toBeFocused();
  await expect(preview.getByText("Privada", { exact: true })).toBeVisible();
  await expect(preview.getByText(/Revisão salva · [a-f0-9]{8}/)).toBeVisible();

  const frame = previewFrame(page);
  const section = frame.locator("#experience");
  const firstEntry = section.locator("[data-ui=career-path] > li").first();
  await expect(section.getByRole("heading", { name: ptTitle })).toBeVisible();
  const firstCard = firstEntry.locator(":scope > .card");
  await firstCard.scrollIntoViewIfNeeded();
  await expect(firstCard).toHaveCSS("animation-name", "none");
  await expect(section.locator("[data-experience-entered]")).toHaveCount(0);
  await expect(frame.getByText(hiddenCompany)).toHaveCount(0);
  await expect(frame.getByText("Textos pendentes neste idioma")).toHaveCount(0);
  await expect(firstEntry).toHaveCSS(
    "grid-template-columns",
    /^\d[\d.]*px \d[\d.]*px \d[\d.]*px$/
  );
  await expect(frame.getByRole("main")).toHaveAttribute("data-theme", "light");
  await expect(frame.getByRole("main")).toHaveCSS("color-scheme", "light");
  await expect(editor).toBeVisible();
  await expect(preview).toBeVisible();
  // Read both boxes together so the iframe's scrolling cannot skew their offsets.
  const offsets = await preview.evaluate((previewPanel) => {
    const editorPanel = document.getElementById("experience-editor");
    if (!editorPanel) throw new Error("Experience editor is not mounted");

    const editorBox = editorPanel.getBoundingClientRect();
    const previewBox = previewPanel.getBoundingClientRect();
    return {
      x: previewBox.left - editorBox.left,
      y: previewBox.top - editorBox.top,
    };
  });
  expect(offsets.x).toBeGreaterThan(0);
  expect(offsets.y).toBeCloseTo(0, 0);
  await preview.screenshot({
    path: info.outputPath("previa-desktop-pt-br-claro.png"),
  });
  await page.screenshot({
    path: info.outputPath("editor-e-previa-desktop.png"),
    fullPage: true,
  });

  const summary = section.locator("summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(section.locator("details").first()).toHaveAttribute("open", "");

  await preview.getByRole("button", { name: "EN", exact: true }).click();
  await preview.getByRole("button", { name: "Escuro", exact: true }).click();
  await expect(section.getByRole("heading", { name: enTitle })).toBeVisible();
  await expect(frame.getByRole("main")).toHaveAttribute("lang", "en");
  await expect(frame.getByRole("main")).toHaveCSS("color-scheme", "dark");
  await expect(frame.getByText("Textos pendentes neste idioma")).toBeVisible();
  await expect(frame.getByText("CELK Sistemas: descrição")).toBeVisible();
  await preview.screenshot({
    path: info.outputPath("previa-desktop-en-escuro.png"),
  });

  await preview.getByRole("button", { name: "Mobile" }).click();
  await expect(firstEntry).toHaveCSS("display", "block");
  await expect(section.getByRole("heading", { name: enTitle })).toBeVisible();
  await preview.getByRole("button", { name: "Desktop" }).click();
  await expect(firstEntry).toHaveCSS(
    "grid-template-columns",
    /^\d[\d.]*px \d[\d.]*px \d[\d.]*px$/
  );

  const anonymous = await browser.newPage({ baseURL: adminQaOrigin });
  try {
    for (const [path, publishedTitle] of [
      ["/", publishedEnTitle],
      ["/pt-br", publishedPtTitle],
    ]) {
      await anonymous.goto(path);
      const experience = anonymous.locator("#experience");
      await expect(
        experience.getByRole("heading", { name: publishedTitle })
      ).toBeVisible();
      await expect(experience.getByText(enTitle)).toHaveCount(0);
      await expect(experience.getByText(ptTitle)).toHaveCount(0);
      await expect(experience.getByText(hiddenCompany)).toHaveCount(0);
    }
  } finally {
    await anonymous.close();
  }

  await preview.getByRole("button", { name: "Voltar à edição" }).click();
  await expect(open).toBeFocused();
  await expect(preview).toHaveCount(0);

  await open.click();
  await page.getByRole("button", { name: "Nova experiência" }).click();
  await expect(editor.getByLabel("Empresa")).toHaveValue("");
  await preview.getByRole("button", { name: "Voltar à edição" }).click();
  await expect(
    editor.getByRole("heading", { name: "Editar experiência" })
  ).toBeFocused();
  await expect(preview).toHaveCount(0);
  await baseline(page.request);
});

test("mobile preview preserves unsaved text, focus and layout at 320 pixels and 200% text", async ({
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  await saveFixture(page.request);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await openWorkspace(page);
  await page.getByRole("button", { name: "Editar Compass UOL" }).click();
  const text = page.getByLabel("Cargo (PT-BR)");
  await text.fill("Alteração ainda não salva QA");
  const editor = page.getByRole("region", { name: "Editar experiência" });
  const open = editor.getByRole("button", { name: "Prévia", exact: true });
  await open.click();
  const preview = page.getByRole("region", { name: "Prévia", exact: true });
  await expect(editor).toBeHidden();
  await expect(preview.getByRole("heading", { name: "Prévia" })).toBeFocused();
  await expect(
    preview.getByText(/Alterações não salvas não aparecem aqui/)
  ).toBeVisible();
  const frame = previewFrame(page);
  await preview.getByRole("button", { name: "Escuro", exact: true }).click();
  await expect(frame.getByRole("main")).toHaveCSS("color-scheme", "dark");
  await expect(frame.getByRole("heading", { name: ptTitle })).toBeVisible();
  await expect(frame.getByText("Alteração ainda não salva QA")).toHaveCount(0);
  await expect(
    preview.getByRole("button", { name: "Revisar publicação" })
  ).toBeEnabled();
  await page.screenshot({
    path: info.outputPath("previa-mobile-pt-br-escuro.png"),
    fullPage: true,
  });

  await preview.getByRole("button", { name: "EN", exact: true }).click();
  await preview.getByRole("button", { name: "Claro", exact: true }).click();
  await expect(frame.getByRole("main")).toHaveCSS("color-scheme", "light");
  await expect(frame.getByRole("heading", { name: enTitle })).toBeVisible();
  await page.screenshot({
    path: info.outputPath("previa-mobile-en-claro.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await frame.locator("html").evaluate(async (node) => {
    node.style.fontSize = "200%";
    node.style.scrollbarGutter = "stable";
    await node.ownerDocument.fonts.ready;
  });
  expect(
    await page
      .locator("html")
      .evaluate((node) => node.scrollWidth <= innerWidth)
  ).toBe(true);
  expect(
    await frame
      .locator("html")
      .evaluate((node) => node.scrollWidth <= node.clientWidth)
  ).toBe(true);
  const previewRole = frame.getByRole("heading", { name: enTitle });
  await expect
    .poll(() =>
      previewRole.evaluate((node) => node.getBoundingClientRect().width)
    )
    .toBeGreaterThanOrEqual(140);
  await previewRole.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("previa-mobile-320-200.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await expect(open).toBeFocused();
  await expect(text).toHaveValue("Alteração ainda não salva QA");
  await expect(
    page.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Alterações não salvas");
  await baseline(page.request);
});

test("rejects guests and non-owners, prevents shared caching and never substitutes a newer revision", async ({
  browser,
  page,
  context,
}, info) => {
  await signInAdminFixture(context);
  const snap = await saveFixture(page.request);
  const path = experiencePreviewHref(snap, "pt-BR", "light");
  const response = await page.goto(path);
  const headers = response!.headers();
  expect(headers["cache-control"]).toContain("private");
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["x-robots-tag"]).toBe("noindex, nofollow");
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'self'"
  );
  expect(headers["referrer-policy"]).toBe("no-referrer");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute(
    "content",
    "noindex, nofollow"
  );
  await expect(
    page.locator('link[rel="canonical"], link[hreflang]')
  ).toHaveCount(0);
  await expect(page.getByRole("heading", { name: ptTitle })).toBeVisible();

  const other = await browser.newContext({ baseURL: adminQaOrigin });
  try {
    const guest = await other.newPage();
    await guest.goto(path);
    await expect(guest).toHaveURL(`${adminQaOrigin}/admin`);
    await expect(guest.getByText(ptTitle)).toHaveCount(0);
    await expect(guest.getByRole("button", { name: /GitHub/i })).toBeVisible();
    await guest.screenshot({
      path: info.outputPath("previa-acesso-negado.png"),
    });
    await signInAdminFixture(other, "123456");
    await guest.goto(path);
    await expect(guest).toHaveURL(`${adminQaOrigin}/admin`);
    await expect(guest.getByText(ptTitle)).toHaveCount(0);
  } finally {
    await other.close();
  }

  const next = await baseline(page.request);
  await page.goto(path);
  await expect(
    page.getByText("Esta revisão não está mais disponível.")
  ).toBeVisible();
  await expect(page.getByText(ptTitle)).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: publishedPtTitle })
  ).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath("previa-revisao-desatualizada.png"),
  });

  await page.goto(experiencePreviewHref(next, "pt-BR", "light"));
  await expect(
    page.getByText("Sem alterações em relação ao publicado.")
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: publishedPtTitle })
  ).toBeVisible();
});
