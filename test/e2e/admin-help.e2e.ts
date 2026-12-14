import { expect, test } from "@playwright/test";

import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });

const help = "/admin/ajuda";
const desktopImage = `${help}/imagens/experiencias-desktop`;

test("keeps the guide and its images private and out of shared caches", async ({
  page,
  context,
}) => {
  await page.goto(help);
  await expect(page).toHaveURL(`${adminQaOrigin}/admin`);
  const guestImage = await page.request.get(desktopImage);
  expect(guestImage.status()).toBe(404);
  expect(guestImage.headers()["cache-control"]).toBe("private, no-store");

  await signInAdminFixture(context, "1");
  await page.goto(help);
  await expect(page).toHaveURL(`${adminQaOrigin}/admin`);
  expect((await page.request.get(desktopImage)).status()).toBe(404);

  await signInAdminFixture(context);
  const response = await page.goto(help);
  await expect(
    page.getByRole("heading", { name: "Ajuda", exact: true })
  ).toBeVisible();
  expect(response?.headers()["cache-control"]).toContain("no-store");
  expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");

  const main = page.getByRole("main");
  const images = await main.getByRole("img").all();
  expect(images).toHaveLength(6);
  await expect(main.locator("figcaption")).toHaveCount(6);

  let totalBytes = 0;
  for (const image of images) {
    const src = await image.getAttribute("src");
    expect(src).toMatch(/^\/admin\/ajuda\/imagens\//);
    expect(await image.getAttribute("alt")).toBeTruthy();
    const asset = await page.request.get(src!);
    expect(asset.status()).toBe(200);
    expect(asset.headers()["content-type"]).toBe("image/webp");
    expect(asset.headers()["cache-control"]).toBe("private, no-store");
    expect(asset.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    const bytes = await asset.body();
    expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
    totalBytes += bytes.length;
  }
  expect(totalBytes).toBeLessThan(220_000);
  expect((await page.request.get(`${help}/imagens/inexistente`)).status()).toBe(
    404
  );
});

test("opens from the desktop menu and exposes a keyboard-accessible guide", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAdminFixture(context);
  await page.goto("/admin/experiencias");
  const menu = page.getByRole("navigation", { name: "Navegação do painel" });
  const helpLink = menu.getByRole("link", { name: "Ajuda", exact: true });
  await expect(helpLink).toHaveAttribute("href", help);
  await helpLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${adminQaOrigin}${help}`);
  await expect(helpLink).toHaveAttribute("aria-current", "page");

  const summary = page.getByRole("navigation", {
    name: "Sumário",
    exact: true,
  });
  await expect(summary.getByRole("listitem")).toHaveCount(6);
  const preview = summary.getByRole("link", { name: "Prévia no celular" });
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#previa-mobile$/);
  const section = page.getByRole("region", { name: "4. Prévia no celular" });
  await expect(section).toBeFocused();
  await section.getByRole("img").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      section
        .getByRole("img")
        .evaluate((node: HTMLImageElement) => node.naturalWidth)
    )
    .toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("ajuda-previa-desktop.png") });
  await expect(section.getByText(/Próximo passo:/)).toBeVisible();
  await section.getByRole("link", { name: "Voltar ao sumário" }).click();
  await expect(summary).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("ajuda-desktop.png") });
});

test("opens help from the mobile menu and fits 320px at 200% text", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAdminFixture(context);
  await page.goto("/admin/experiencias");
  await page.getByRole("button", { name: "Abrir menu do painel" }).click();
  await page.getByRole("link", { name: "Ajuda", exact: true }).click();
  await expect(page).toHaveURL(`${adminQaOrigin}${help}`);
  await expect(
    page.getByRole("heading", { name: "Ajuda", exact: true })
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("ajuda-mobile.png") });
  const summary = page.getByRole("navigation", {
    name: "Sumário",
    exact: true,
  });
  await summary.getByRole("link", { name: "Lista no celular" }).click();
  const mobileStep = page.getByRole("region", { name: "2. Lista no celular" });
  await expect(mobileStep).toBeFocused();
  await mobileStep.getByRole("img").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      mobileStep
        .getByRole("img")
        .evaluate((node: HTMLImageElement) => node.naturalWidth)
    )
    .toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("ajuda-lista-mobile.png") });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await summary.getByRole("link", { name: "Se uma etapa bloquear" }).click();
  await expect(
    page.getByText("Conflito no rascunho", { exact: true })
  ).toBeVisible();
  const blockers = page.getByRole("region", { name: "Se uma etapa bloquear" });
  await expect(
    blockers.getByText("A revisão do Codex não iniciou")
  ).toBeVisible();
  await expect(
    blockers.getByText(/copie o texto completo, incluindo a linha Commit:/)
  ).toBeVisible();
  await expect(
    blockers.getByText(/Não envie outro pedido para o mesmo commit/)
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320);
  await page.screenshot({
    path: info.outputPath("ajuda-mobile-320-texto-200.png"),
  });
});
