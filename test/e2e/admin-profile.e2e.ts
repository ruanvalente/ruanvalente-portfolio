import { expect, test } from "@playwright/test";
import sharp from "sharp";

import published from "../../content/profile.json";

import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const draftPath = "/api/admin/drafts/profile";
const publishPath = "/api/admin/publish/profile";
const liveCopy = published.translations["pt-BR"];
const draftRole =
  liveCopy.role === "Cargo sintético de QA"
    ? "Outro cargo sintético de QA"
    : "Cargo sintético de QA";

test("keeps profile and photo drafts private, then opens an exact reviewed editorial PR", async ({
  page,
  context,
}, info) => {
  await page.goto("/admin/perfil");
  await expect(page).toHaveURL(/\/admin$/);
  expect(
    (
      await page.request.put(draftPath, { headers: { Origin: adminQaOrigin } })
    ).status()
  ).toBe(401);

  await signInAdminFixture(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir menu do painel" }).click();
  await page.getByRole("link", { name: "Perfil e foto" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Perfil e foto"
  );
  await page.getByLabel("Título profissional").fill(draftRole);
  await page
    .getByLabel("Texto alternativo da foto")
    .fill("Retrato sintético para QA");
  await page.getByRole("radio", { name: /^EN/ }).check();
  await page
    .getByLabel("Texto alternativo da foto")
    .fill("Synthetic portrait for QA");

  const file = page.getByLabel("Escolher foto");
  await file.setInputFiles({
    name: "not-an-image.png",
    mimeType: "image/png",
    buffer: Buffer.from("<html>fixture</html>"),
  });
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: /JPEG, PNG ou WebP válida/ })
  ).toBeVisible();
  await expect(page.getByLabel("Texto alternativo da foto")).toHaveValue(
    "Synthetic portrait for QA"
  );

  const buffer = await sharp({
    create: { width: 700, height: 610, channels: 3, background: "#8f7668" },
  })
    .png()
    .toBuffer();
  await file.setInputFiles({
    name: "synthetic.png",
    mimeType: "image/png",
    buffer,
  });
  const save = page.waitForResponse(
    (response) =>
      response.url().endsWith(draftPath) && response.status() === 200
  );
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  const snapshot = await (await save).json();
  await expect(page.getByRole("status")).toHaveText(/Rascunho privado salvo/);
  await page.screenshot({
    path: info.outputPath("perfil-80-editor-mobile.png"),
    fullPage: true,
  });
  const url = await page
    .getByRole("link", { name: "Prévia (nova aba)" })
    .getAttribute("href");
  expect(url).toContain(snapshot.revision);

  const preview = await context.newPage();
  await preview.setViewportSize({ width: 390, height: 844 });
  const previewResponse = await preview.goto(url!);
  expect(previewResponse?.headers()["cache-control"]).toContain(
    "private, no-store"
  );
  await expect(
    preview.getByRole("img", { name: "Synthetic portrait for QA" })
  ).toHaveAttribute("src", /^data:image\/webp;base64,/);
  await expect(
    preview.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  await preview.getByRole("link", { name: "PT-BR", exact: true }).click();
  await expect(preview.getByRole("heading", { level: 1 })).toContainText(
    "Cargo sintético de QA"
  );
  await preview.screenshot({
    path: info.outputPath("perfil-80-previa-mobile.png"),
    fullPage: true,
  });
  await preview.setViewportSize({ width: 1440, height: 900 });
  await preview.screenshot({
    path: info.outputPath("perfil-80-previa-desktop.png"),
    fullPage: true,
  });

  await preview.getByRole("checkbox", { name: /Conferi a foto/ }).check();
  const confirmation = preview.waitForResponse((response) =>
    response.url().endsWith(publishPath)
  );
  await preview.getByRole("button", { name: "Criar PR para revisão" }).click();
  const pull = await (await confirmation).json();
  expect(pull).toMatchObject({
    status: "opened",
    draft: true,
    number: expect.any(Number),
  });
  await expect(preview.getByRole("link", { name: /Abrir PR #/ })).toBeVisible();

  await page.goto("/pt-br");
  const hero = page.locator("#hero");
  await expect(
    hero.getByRole("heading", { level: 1 }).locator("span").last()
  ).toHaveText(liveCopy.role);
  const photo = hero.getByRole("img", {
    name: liveCopy.portraitAlt,
    exact: true,
  });
  const source = new URL((await photo.getAttribute("src"))!, adminQaOrigin);
  expect(source.searchParams.get("url") ?? source.pathname).toBe(
    published.portrait
  );
  if (snapshot.portrait.path !== published.portrait) {
    expect((await page.request.get(snapshot.portrait.path)).status()).toBe(404);
  }
});
