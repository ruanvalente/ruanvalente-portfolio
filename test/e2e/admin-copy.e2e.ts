import { expect, test } from "@playwright/test";

import published from "../../content/copy.json";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const draft = "/api/admin/drafts/copy";
const publish = "/api/admin/publish/copy";
const pt = "Texto privado QA em português";
const en = "Private English QA copy";
const recipient = "contato-qa@example.test";

test("edits and privately reviews institutional copy without altering the public Home or sending mail", async ({
  page,
  context,
  browser,
}, info) => {
  await page.goto("/admin/textos");
  await expect(page).toHaveURL(/\/admin$/);
  expect(
    (
      await page.request.put(draft, {
        data: {},
        headers: { Origin: adminQaOrigin },
      })
    ).status()
  ).toBe(401);
  await signInAdminFixture(context);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/textos");
  await expect(
    page.getByRole("heading", { name: "Textos e contato" })
  ).toBeVisible();
  const section = page.getByLabel("Seção dos textos");
  const save = page.getByRole("button", { name: "Salvar rascunho" });
  const move = page.getByRole("button", {
    name: "Descer princípio " + published.principles[0],
  });
  await move.focus();
  await page.keyboard.press("Enter");
  await expect(move).toBeFocused();
  await page.locator("#main-content").screenshot({
    path: info.outputPath("copy-83-editor-desktop-ptbr.png"),
  });

  await section.selectOption("contact");
  await page.getByLabel("Mensagem de contato (PT-BR)").fill(pt);
  const address = page.getByLabel("Endereço público de e-mail");
  await address.fill("não é um endereço");
  await save.click();
  await expect(page.locator("#main-content").getByRole("alert")).toContainText(
    "Endereço público de e-mail"
  );
  await address.fill(recipient);
  const github = page.getByLabel("URL do perfil GitHub");
  await github.fill("https://example.test/outro");
  await save.click();
  await expect(page.locator("#main-content").getByRole("alert")).toContainText(
    "URL do perfil GitHub"
  );
  await github.fill("https://github.com/qa-example");
  await page.getByRole("radio", { name: /^EN/ }).check();
  await page.getByLabel("Mensagem de contato (EN)").fill(en);
  await section.selectOption("navigation");
  await page.getByLabel("Link Contato (EN)").fill("QA Contact");
  await section.selectOption("footer");
  await page.getByLabel("Assinatura (EN)").fill("Synthetic QA footer");

  await page.setViewportSize({ width: 320, height: 640 });
  const zoom = await page.addStyleTag({
    content: "html { font-size: 200% !important; }",
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  await page.locator("#main-content").screenshot({
    path: info.outputPath("copy-83-editor-mobile-320-en-texto-200.png"),
  });

  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith(draft) && response.request().method() === "PUT"
  );
  await save.click();
  const savedResponse = await saved;
  expect(savedResponse.status()).toBe(200);
  const snapshot = await savedResponse.json();
  expect(snapshot.copy.principles.slice(0, 2)).toEqual([
    published.principles[1],
    published.principles[0],
  ]);
  expect(snapshot.copy.contact.email).toBe(recipient);
  await expect(page.getByRole("status")).toContainText(
    "Rascunho privado salvo"
  );

  await zoom.evaluate((node) => {
    node.parentNode?.removeChild(node);
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const link = page.getByRole("link", { name: "Prévia dos textos" });
  const preview = await link.getAttribute("href");
  expect(preview).toContain(snapshot.revision);

  const anonymous = await browser.newContext({ baseURL: adminQaOrigin });
  const visitor = await anonymous.newPage();
  await visitor.goto(preview!);
  await expect(visitor).toHaveURL(/\/admin$/);
  for (const [route, text] of [
    ["/", en],
    ["/pt-br", pt],
  ]) {
    await visitor.goto(route);
    await expect(visitor.getByText(text, { exact: true })).toHaveCount(0);
    await expect(
      visitor.locator(`#contact a[href="mailto:${published.contact.email}"]`)
    ).toBeVisible();
  }
  await anonymous.close();

  const privateResponse = await page.goto(preview!);
  expect(privateResponse?.headers()["cache-control"]).toContain(
    "private, no-store"
  );
  expect(privateResponse?.headers()["x-robots-tag"]).toContain("noindex");
  const contact = page.locator("#contact");
  await expect(contact.getByText(pt, { exact: true })).toBeVisible();
  await expect(contact.locator("a[href]")).toHaveCount(0);
  await expect(
    contact.getByRole("button", {
      name: published.strings["pt-BR"]["contact.form.openMail"],
    })
  ).toBeDisabled();
  await contact.screenshot({
    path: info.outputPath("copy-83-previa-mobile-ptbr.png"),
  });

  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(contact.getByText(en, { exact: true })).toBeVisible();
  await expect(page.getByText("QA Contact", { exact: true })).toBeVisible();
  await expect(page.getByText("Synthetic QA footer")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await contact.screenshot({
    path: info.outputPath("copy-83-previa-desktop-en.png"),
  });

  const create = page.getByRole("button", { name: "Criar PR para revisão" });
  await expect(create).toBeDisabled();
  await page.getByRole("checkbox", { name: /Conferi os dois idiomas/ }).check();
  const result = page.waitForResponse((response) =>
    response.url().endsWith(publish)
  );
  await create.click();
  expect(await (await result).json()).toMatchObject({
    status: "opened",
    draft: true,
  });
  await expect(page.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();

  await page.getByRole("link", { name: "Voltar aos textos" }).click();
  await page
    .getByLabel("Título dos princípios (PT-BR)", { exact: true })
    .fill("Outro título para QA");
  await save.click();
  await expect(link).toBeVisible();
  await page.goto(preview!);
  await expect(page.getByRole("status")).toContainText(
    "Esta revisão não está disponível"
  );
});
