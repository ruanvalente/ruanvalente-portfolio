import copyData from "../../content/copy.json";
import { expect, test } from "@playwright/test";
import { adminQaOrigin } from "../fixtures/admin";
import { signInAdminFixture as signIn } from "../fixtures/admin-session";

const copyLabels = copyData.strings;

test.use({ baseURL: adminQaOrigin });

test("protects the editorial shell and links only implemented sections", async ({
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
  await expect(
    nav.getByRole("link", { name: "Perfil e foto" })
  ).toHaveAttribute("href", "/admin/perfil");
  await expect(nav.getByRole("link", { name: "Tecnologias" })).toHaveAttribute(
    "href",
    "/admin/tecnologias"
  );
  await expect(
    nav.getByRole("link", {
      name: copyLabels["pt-BR"]["nav.projects"],
      exact: true,
    })
  ).toHaveAttribute("href", "/admin/projetos");
  await expect(nav.getByRole("link", { name: "Publicações" })).toHaveAttribute(
    "href",
    "/admin/publicacoes"
  );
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
    page.getByRole("navigation", { name: copyLabels["pt-BR"]["nav.primary"] })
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
  const edit = page.getByRole("button", { name: "Editar Compass UOL" });
  await edit.click();
  await page
    .getByLabel("Cargo (PT-BR)", { exact: true })
    .fill("Texto local da sessão de QA");
  await page.getByRole("button", { name: "Voltar" }).click();
  await expect(edit).toBeFocused();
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
  await expect(page.getByRole("link", { name: "Perfil e foto" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Tecnologias" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Textos e contato" })
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", {
      name: copyLabels["pt-BR"]["nav.projects"],
      exact: true,
    })
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "SEO", exact: true })
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Currículos" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Publicações" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ajuda" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ver site" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Nova experiência" })
  ).toBeFocused();
  await active.focus();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await trigger.click();
  await active.click();
  await expect(trigger).toBeFocused();
  await edit.click();
  await expect(page.getByLabel("Cargo (PT-BR)", { exact: true })).toHaveValue(
    "Texto local da sessão de QA"
  );
  await expect(
    page.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveText("Alterações não salvas");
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
