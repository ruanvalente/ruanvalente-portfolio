import type { BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";

import { ADMIN_GITHUB_ID, ADMIN_SESSION_SECONDS } from "../../lib/admin/config";
import { adminQaEnv, adminQaOrigin } from "./admin";

export async function signInAdminFixture(context: BrowserContext) {
  const name = "portfolio-admin.session";
  const value = await encode({
    token: { sub: ADMIN_GITHUB_ID, signedInAt: Date.now() },
    salt: name,
    secret: adminQaEnv.AUTH_SECRET,
    maxAge: ADMIN_SESSION_SECONDS,
  });
  await context.addCookies([
    { name, value, url: adminQaOrigin, httpOnly: true, sameSite: "Lax" },
  ]);
}
