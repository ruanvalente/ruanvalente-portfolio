import { expect, test, type BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";

import { ADMIN_GITHUB_ID, ADMIN_SESSION_SECONDS } from "../../lib/admin/config";
import { adminQaEnv, adminQaOrigin } from "../fixtures/admin";

test.use({ baseURL: adminQaOrigin });

const cookie = "portfolio-admin.session";
async function signIn(context: BrowserContext) {
  const value = await encode({
    token: { sub: ADMIN_GITHUB_ID, signedInAt: Date.now() },
    salt: cookie,
    secret: adminQaEnv.AUTH_SECRET,
    maxAge: ADMIN_SESSION_SECONDS,
  });
  await context.addCookies([
    {
      name: cookie,
      value,
      url: adminQaOrigin,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test("protects the editorial shell and shows the first implemented section", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/experiencias");
  await expect(page).toHaveURL(`${adminQaOrigin}/admin`);
  await expect(
    page.getByRole("button", { name: "Entrar com GitHub" })
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegação do painel" })
  ).toHaveCount(0);

  await signIn(context);
  await page.goto("/admin");
  await expect(page).toHaveURL(`${adminQaOrigin}/admin/experiencias`);
  const nav = page.getByRole("navigation", { name: "Navegação do painel" });
  await expect(nav.getByRole("link", { name: "Experiências" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(nav.getByText("Fluxo", { exact: true })).toBeVisible();
  await expect(nav.getByRole("link")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Conta de Ruan Valente" })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver site" })).toHaveAttribute(
    "href",
    "/pt-br"
  );
  await page.screenshot({
    path: info.outputPath("admin-shell-desktop.png"),
    fullPage: true,
  });

  await page.getByRole("link", { name: "Ver site" }).click();
  await expect(
    page.getByRole("navigation", { name: "Navegação principal" })
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegação do painel" })
  ).toHaveCount(0);
});

test("supports keyboard disclosure and preserves the unsaved draft on mobile", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(context);
  await page.goto("/admin/experiencias");
  await page.screenshot({
    path: info.outputPath("admin-shell-mobile-fechado.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Abrir rascunho" }).click();
  await page
    .getByLabel("Cargo (PT-BR)", { exact: true })
    .fill("Texto local da sessão de QA");
  const trigger = page.getByRole("button", { name: /menu do painel/ });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const active = page.getByRole("link", { name: "Experiências" });
  await expect(active).toBeFocused();
  await expect(active).toHaveAttribute("aria-current", "page");
  await page.screenshot({
    path: info.outputPath("admin-shell-mobile-aberto.png"),
    fullPage: true,
  });

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ver site" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Experiência", { exact: true })).toBeFocused();
  await active.focus();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await trigger.click();
  await active.click();
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel("Cargo (PT-BR)", { exact: true })).toHaveValue(
    "Texto local da sessão de QA"
  );
  await expect(page.getByRole("status")).toHaveText("Alterações não salvas");
});

test("keeps navigation and focus reachable at 320px with doubled root text", async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(context);
  await page.goto("/admin/experiencias");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.getByRole("button", { name: "Abrir menu do painel" }).click();
  await expect(page.getByRole("link", { name: "Experiências" })).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(320);
  await page.screenshot({
    path: info.outputPath("admin-shell-320-texto-200.png"),
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Abrir menu do painel" })
  ).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Experiências", exact: true })
  ).toBeVisible();
});
