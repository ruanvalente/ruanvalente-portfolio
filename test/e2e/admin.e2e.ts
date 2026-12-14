import copyData from "../../content/copy.json";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";

import { ADMIN_GITHUB_ID, ADMIN_SESSION_SECONDS } from "../../lib/admin/config";

import { adminQaEnv, adminQaOrigin as origin } from "../fixtures/admin";
const copyLabels = copyData.strings;

const cookie = "portfolio-admin.session";

test("previews without OAuth secrets expose neither admin nor callback", async ({
  request,
}) => {
  for (const path of [
    "/admin",
    "/admin/experiencias",
    "/api/admin/auth/callback/github",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  }
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).not.toContain("/admin");
});

test.describe("admin with isolated OAuth fixture", () => {
  test.use({ baseURL: origin });

  test("starts GitHub OAuth with PKCE, then blocks callbacks without state", async ({
    page,
    request,
  }) => {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Painel do portfólio" })
    ).toBeVisible();
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
      "content",
      "noindex, nofollow"
    );
    expect(await page.locator('link[rel="canonical"]').count()).toBe(0);
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(
      page.getByRole("link", { name: "Voltar ao portfólio" })
    ).toHaveAttribute("href", "/pt-br");
    await expect(page.locator("body")).not.toContainText(
      adminQaEnv.AUTH_GITHUB_SECRET
    );
    expect(
      (
        await request.post("/api/admin/auth/login", { maxRedirects: 0 })
      ).status()
    ).toBe(403);
    await page.route("https://github.com/login/oauth/authorize?**", (route) =>
      route.fulfill({ status: 200, body: "OAuth request intercepted for QA" })
    );
    const response = page.waitForResponse(
      (item) =>
        item.url().endsWith("/api/admin/auth/login") &&
        item.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Entrar com GitHub" }).click();
    const login = await response;
    expect(login.status()).toBe(303);
    const authorization = new URL(login.headers()["location"]);
    expect(authorization.origin).toBe("https://github.com");
    expect(authorization.searchParams.get("client_id")).toBe(
      adminQaEnv.AUTH_GITHUB_ID
    );
    expect(authorization.searchParams.get("redirect_uri")).toBe(
      `${origin}/api/admin/auth/callback/github`
    );
    expect(authorization.searchParams.get("code_challenge_method")).toBe(
      "S256"
    );
    expect(authorization.searchParams.get("state")).toBeTruthy();
    expect(authorization.searchParams.get("scope") ?? "").toBe("");
    const callback = await request.get("/api/admin/auth/callback/github", {
      maxRedirects: 0,
    });
    expect(callback.headers()["location"]).toContain("/admin?error=");
    expect(callback.headers()["referrer-policy"]).toBe("no-referrer");
  });

  test("protects both the page and direct logout; supports a valid owner session", async ({
    page,
    context,
  }) => {
    const setSession = async (sub: string, signedInAt: number) => {
      const value = await encode({
        token: { sub, signedInAt },
        salt: cookie,
        secret: adminQaEnv.AUTH_SECRET,
        maxAge: ADMIN_SESSION_SECONDS,
      });
      await context.addCookies([
        { name: cookie, value, url: origin, httpOnly: true, sameSite: "Lax" },
      ]);
    };

    for (const [owner, when] of [
      ["222", Date.now()],
      [ADMIN_GITHUB_ID, Date.now() - (ADMIN_SESSION_SECONDS + 1) * 1000],
    ] as const) {
      await setSession(owner, when);
      await page.goto("/admin");
      await expect(
        page.getByRole("button", { name: "Entrar com GitHub" })
      ).toBeVisible();
      const response = await context.request.post("/api/admin/auth/logout", {
        headers: { Origin: origin },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(401);
    }

    await setSession(ADMIN_GITHUB_ID, Date.now());
    const admin = await page.goto("/admin");
    expect(admin?.headers()["cache-control"]).toContain("no-store");
    await expect(
      page.getByRole("heading", { name: "Experiências", exact: true })
    ).toBeVisible();
    await expect(page).toHaveURL(`${origin}/admin/experiencias`);
    await page.getByRole("button", { name: "Conta de Ruan Valente" }).click();
    await page.getByRole("menuitem", { name: "Sair", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Entrar com GitHub" })
    ).toBeVisible();
    expect(
      (await context.cookies()).find((item) => item.name === cookie)
    ).toBeUndefined();

    await page.getByRole("link", { name: "Voltar ao portfólio" }).click();
    await expect(page).toHaveURL(`${origin}/pt-br`);
    await expect(
      page.getByRole("navigation", { name: copyLabels["pt-BR"]["nav.primary"] })
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(
      page.locator('script[type="application/ld+json"]')
    ).toHaveCount(1);

    for (const path of ["/", "/pt-br"]) {
      const response = await page.goto(path);
      expect(response?.ok()).toBe(true);
      await expect(
        page.getByRole("link", { name: "Painel do portfólio" })
      ).toHaveCount(0);
    }
  });
});
