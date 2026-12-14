import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

import {
  RESUME_MAX_BYTES,
  RESUME_TYPE,
} from "../../lib/admin/resumes/contract";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });
const endpoint = "/api/admin/drafts/resumes/";
const publish = "/api/admin/publish/resumes/";
const filename = {
  en: "ruanvalente-resume-en.pdf",
  "pt-BR": "ruanvalente-resume.pdf",
};

async function fixturePdf(label: string) {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText(`Synthetic PDF - ${label}`);
  return Buffer.from(await pdf.save());
}

test("replaces each resume privately and publishes only the explicitly approved locale", async ({
  page,
  browser,
  context,
}, info) => {
  await page.goto("/admin/curriculos");
  await expect(page).toHaveURL(/\/admin$/);
  const fake = await fixturePdf("PT-BR");
  const fakeEn = await fixturePdf("EN");
  const denied = await page.request.put(endpoint + "en", {
    headers: { Origin: adminQaOrigin, "Content-Type": RESUME_TYPE },
    data: fakeEn,
  });
  expect(denied.status()).toBe(401);

  await signInAdminFixture(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin");
  const menu = page.getByRole("navigation", { name: "Navegação do painel" });
  const entry = menu.getByRole("link", { name: "Currículos" });
  await entry.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/admin\/curriculos$/);

  const pt = page.getByRole("region", { name: "Currículo PT-BR" });
  const en = page.getByRole("region", { name: "Currículo EN" });
  const input = pt.getByLabel("Novo PDF (PT-BR)");
  const save = pt.getByRole("button", { name: "Salvar rascunho (PT-BR)" });
  const baseSha = "a".repeat(40);

  expect(
    (
      await page.request.put(endpoint + "en", {
        headers: {
          Origin: "https://example.test",
          "Content-Type": RESUME_TYPE,
        },
        data: fakeEn,
      })
    ).status()
  ).toBe(403);

  for (const [wrongFile, error] of [
    [Buffer.from("%PDF-1.7\nnot a valid document\n%%EOF"), "PDF válido"],
    [Buffer.alloc(RESUME_MAX_BYTES + 1), "3 MiB"],
  ] as const) {
    await input.setInputFiles({
      name: "other-name.pdf",
      mimeType: RESUME_TYPE,
      buffer: wrongFile,
    });
    await save.click();
    await expect(pt.getByRole("alert")).toContainText(error);
  }

  await input.setInputFiles({
    name: "original-personal-name.pdf",
    mimeType: RESUME_TYPE,
    buffer: fake,
  });
  const storedPt = page.waitForResponse(
    (res) =>
      res.url().endsWith(endpoint + "pt-BR") && res.request().method() === "PUT"
  );
  await save.focus();
  await page.keyboard.press("Enter");
  const snapshotPt = await (await storedPt).json();
  expect(snapshotPt.baseSha).toBe(baseSha);
  expect(snapshotPt).not.toHaveProperty("base64");
  await expect(pt.getByRole("status")).toContainText("Rascunho privado salvo");
  await expect(en.getByRole("status")).toContainText(
    "Publicado · sem rascunho"
  );
  const privatePt = pt.getByRole("link", {
    name: "Baixar rascunho privado (PT-BR)",
  });
  const draftUrl = (await privatePt.getAttribute("href"))!;
  const draftResponse = await page.request.get(draftUrl);
  expect(draftResponse.headers()).toMatchObject({
    "content-type": RESUME_TYPE,
    "content-disposition": `attachment; filename="${filename["pt-BR"]}"`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
  expect(await draftResponse.body()).toEqual(fake);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    privatePt.click(),
  ]);
  expect(download.suggestedFilename()).toBe(filename["pt-BR"]);
  expect(await readFile((await download.path())!)).toEqual(fake);
  await expect(page.getByText("original-personal-name.pdf")).toHaveCount(0);

  await page
    .locator("#main-content")
    .screenshot({ path: info.outputPath("curriculos-desktop-1440x900.png") });
  const guest = await browser.newContext({ baseURL: adminQaOrigin });
  expect((await guest.request.get(draftUrl)).status()).toBe(401);
  for (const [locale, bytes] of [
    ["pt-BR", fake],
    ["en", fakeEn],
  ] as const) {
    const live = await guest.request.get(`/${filename[locale]}`);
    expect(live.headers()).toMatchObject({
      "content-type": RESUME_TYPE,
      "content-disposition": `attachment; filename="${filename[locale]}"`,
    });
    expect(await live.body()).not.toEqual(bytes);
  }
  await guest.close();

  await en.getByLabel("Novo PDF (EN)").setInputFiles({
    name: "test-en.pdf",
    mimeType: RESUME_TYPE,
    buffer: fakeEn,
  });
  await en.getByRole("button", { name: "Salvar rascunho (EN)" }).click();
  await expect(en.getByRole("status")).toContainText("Rascunho privado salvo");
  expect(await (await page.request.get(draftUrl)).body()).toEqual(fake);

  await page.setViewportSize({ width: 320, height: 640 });
  const zoom = await page.addStyleTag({
    content: "html { font-size: 200% !important; }",
  });
  const checkbox = pt.getByRole("checkbox", { name: /Conferi o PDF em PT-BR/ });
  const discard = pt.getByRole("button", {
    name: "Descartar rascunho (PT-BR)",
  });
  await privatePt.focus();
  await page.keyboard.press("Tab");
  await expect(discard).toBeFocused();
  expect(
    await discard.evaluate((button) => {
      const range = document.createRange();
      const text = button.firstChild;
      if (!text) return false;
      range.setStart(text, 0);
      range.setEnd(text, "Descartar".length);
      return (
        range.getClientRects().length === 1 && button.matches(":focus-visible")
      );
    })
  ).toBe(true);
  await expect(pt.getByText("Nenhum PDF selecionado")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  await page.locator("#main-content").screenshot({
    path: info.outputPath("curriculos-mobile-320x640-texto-200.png"),
  });
  await zoom.evaluate((node) => {
    node.parentNode?.removeChild(node);
  });

  const create = pt.getByRole("button", { name: "Criar PR para revisão" });
  await expect(create).toBeDisabled();
  expect(
    (
      await page.request.post(publish + "pt-BR", {
        headers: { Origin: adminQaOrigin },
        data: { baseSha, revision: snapshotPt.revision, confirmed: false },
      })
    ).status()
  ).toBe(400);
  await checkbox.check();
  const opened = page.waitForResponse((res) =>
    res.url().endsWith(publish + "pt-BR")
  );
  await create.click();
  expect(await (await opened).json()).toMatchObject({
    status: "opened",
    draft: true,
  });
  await expect(pt.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();
  await expect(
    en.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();

  await pt.getByRole("button", { name: "Descartar rascunho (PT-BR)" }).click();
  await expect(pt.getByRole("status")).toContainText(
    "Publicado · sem rascunho"
  );
  expect((await page.request.get(draftUrl)).status()).toBe(404);
  await expect(en.getByRole("status")).toContainText("Rascunho privado salvo");
});
