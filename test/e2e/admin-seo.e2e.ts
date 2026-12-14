import { expect, test } from "@playwright/test";
import sharp from "sharp";

import published from "../../content/seo.json";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture } from "../fixtures/admin-session";

test.use({ baseURL: adminQaOrigin });
const draft = "/api/admin/drafts/seo";
const publish = "/api/admin/publish/seo";

test("keeps SEO metadata available in public HTML without reading private drafts", async ({
  request,
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    userAgent: "facebookexternalhit/1.1",
  });
  try {
    const page = await context.newPage();
    for (const [language, pathname] of [
      ["en", "/"],
      ["pt-BR", "/pt-br"],
    ] as const) {
      await page.goto(adminQaOrigin + pathname);
      const copy = published[language];
      await expect(page).toHaveTitle(copy.title);
      await expect(
        page.locator('head meta[name="description"]')
      ).toHaveAttribute("content", copy.description);
      await expect(
        page.locator('head meta[property="og:title"]')
      ).toHaveAttribute("content", copy.title);
      await expect(
        page.locator('head meta[name="twitter:title"]')
      ).toHaveAttribute("content", copy.title);
      const canonical = new URL(
        (await page.locator('link[rel="canonical"]').getAttribute("href"))!
      );
      expect(canonical.origin).toBe("https://ruanvalente-portfolio.vercel.app");
      expect(canonical.pathname).toBe(pathname);
      await expect(page.locator('link[hreflang="x-default"]')).toHaveCount(1);
      const image =
        copy.image ?? `${pathname === "/" ? "" : pathname}/opengraph-image`;
      for (const selector of [
        'meta[property="og:image"]',
        'meta[name="twitter:image"]',
      ]) {
        const imageUrl = new URL(
          (await page.locator(selector).getAttribute("content"))!
        );
        expect(imageUrl.origin).toBe(canonical.origin);
        expect(imageUrl.pathname).toBe(image);
      }
    }
  } finally {
    await context.close();
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("https://ruanvalente-portfolio.vercel.app/pt-br");
  expect(sitemap).not.toMatch(/\/admin|\/previa/);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain(
    "Sitemap: https://ruanvalente-portfolio.vercel.app/sitemap.xml"
  );
});

function syntheticPng(background: string) {
  return sharp({
    create: { width: 1200, height: 630, channels: 3, background },
  })
    .png()
    .toBuffer();
}

test("saves bilingual SEO and approved media privately and reviews an exact revision", async ({
  page,
  context,
  browser,
}, info) => {
  test.setTimeout(60_000);
  const anonymous = await page.request.put(draft, {
    headers: { Origin: adminQaOrigin },
    multipart: {},
  });
  expect(anonymous.status()).toBe(401);
  await signInAdminFixture(context);
  await page.goto("/admin/seo");
  await expect(
    page.getByRole("link", { name: "SEO", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByLabel("Título da página")
    .fill("Metadados fictícios PT-BR QA 85");
  await page
    .getByLabel("Descrição da página")
    .fill("Descrição fictícia para revisar o compartilhamento.");
  await page.getByLabel("Imagem de compartilhamento").setInputFiles({
    name: "not-an-image.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  });
  const save = page.getByRole("button", { name: "Salvar rascunho" });
  await save.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "JPEG, PNG ou WebP válida" })
  ).toContainText("JPEG, PNG ou WebP válida");

  await page.getByLabel("Imagem de compartilhamento").setInputFiles({
    name: "synthetic.png",
    mimeType: "image/png",
    buffer: await syntheticPng("#323f6a"),
  });
  await page
    .getByLabel("Texto alternativo da imagem")
    .fill("Exemplo fictício em azul.");
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Rascunho privado salvo" })
  ).toBeVisible();
  await page.getByRole("radio", { name: /^EN/ }).check();
  await page.getByLabel("Título da página").fill("Synthetic metadata EN QA 85");
  await page
    .getByLabel("Descrição da página")
    .fill("A synthetic description for the sharing preview.");
  await page.getByLabel("Imagem de compartilhamento").setInputFiles({
    name: "synthetic-english.png",
    mimeType: "image/png",
    buffer: await syntheticPng("#775145"),
  });
  await page
    .getByLabel("Texto alternativo da imagem")
    .fill("Synthetic terra cotta artwork.");
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Rascunho privado salvo" })
  ).toBeVisible();
  await page.getByRole("link", { name: "Prévia de SEO" }).click();
  await expect(
    page.getByRole("heading", { name: "Synthetic metadata EN QA 85" })
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Synthetic terra cotta artwork." })
  ).toHaveAttribute("src", /^data:image\/webp;base64,/);
  await page.screenshot({
    path: info.outputPath("seo-preview-en-desktop.png"),
    fullPage: true,
  });

  await page.getByRole("link", { name: "PT-BR", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Metadados fictícios PT-BR QA 85" })
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Exemplo fictício em azul." })
  ).toHaveAttribute("src", /^data:image\/webp;base64,/);
  const url = page.url();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: info.outputPath("seo-preview-ptbr-mobile.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(320);
  const response = await page.request.get(url);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["x-robots-tag"]).toContain("noindex");

  const outsider = await browser.newContext();
  try {
    const privateResponse = await outsider.request.get(url, {
      maxRedirects: 0,
    });
    expect(privateResponse.headers().location).toContain("/admin");
    const publicHtml = await (
      await outsider.request.get(`${adminQaOrigin}/pt-br`)
    ).text();
    expect(publicHtml).not.toContain("Metadados fictícios PT-BR QA 85");
  } finally {
    await outsider.close();
  }

  await page
    .getByRole("checkbox", { name: "Conferi a prévia de SEO em PT-BR e EN." })
    .check();
  const result = page.waitForResponse((request) =>
    request.url().endsWith(publish)
  );
  await page.getByRole("button", { name: "Criar PR para revisão" }).click();
  expect((await result).ok()).toBe(true);
  await expect(
    page.getByRole("status").filter({ hasText: "PR criado em rascunho" })
  ).toBeVisible();
});
