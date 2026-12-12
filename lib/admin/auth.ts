import "server-only";

import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

import {
  ADMIN_AUTH_PATH,
  ADMIN_GITHUB_ID,
  ADMIN_PATH,
  ADMIN_SESSION_SECONDS,
  readAdminConfig,
} from "./config";

type AdminConfig = NonNullable<ReturnType<typeof readAdminConfig>>;

export function createAdminAuthConfig(config: AdminConfig): NextAuthConfig {
  return {
    basePath: ADMIN_AUTH_PATH,
    secret: config.secret,
    trustHost: true,
    useSecureCookies: config.secure,
    providers: [
      GitHub({
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        checks: ["state", "pkce"],
        authorization: { params: { scope: "" } },
        userinfo: {
          url: "https://api.github.com/user",
          async request({ tokens }: { tokens: { access_token?: string } }) {
            if (!tokens.access_token)
              throw new Error("GitHub token unavailable");
            const response = await fetch("https://api.github.com/user", {
              headers: {
                Authorization: `Bearer ${tokens.access_token}`,
                Accept: "application/vnd.github+json",
              },
              cache: "no-store",
              redirect: "error",
              signal: AbortSignal.timeout(10_000),
            });
            if (!response.ok) throw new Error("GitHub profile unavailable");

            const { id } = (await response.json()) as { id?: number };
            if (!Number.isSafeInteger(id))
              throw new Error("Invalid GitHub account ID");

            return { id: String(id) };
          },
        },
        profile(profile) {
          return { id: String(profile.id) };
        },
      }),
    ],
    pages: { signIn: ADMIN_PATH, error: ADMIN_PATH },
    session: { strategy: "jwt", maxAge: ADMIN_SESSION_SECONDS },
    cookies: {
      sessionToken: {
        name: `${config.secure ? "__Host-" : ""}portfolio-admin.session`,
        options: {
          httpOnly: true,
          secure: config.secure,
          sameSite: "lax",
          path: "/",
        },
      },
    },
    callbacks: {
      signIn({ account, profile }) {
        return (
          account?.provider === "github" &&
          account.providerAccountId === ADMIN_GITHUB_ID &&
          profile?.id === ADMIN_GITHUB_ID
        );
      },
      jwt({ token, account }) {
        if (account) {
          if (
            account.provider !== "github" ||
            account.providerAccountId !== ADMIN_GITHUB_ID
          ) {
            return null;
          }
          return { sub: ADMIN_GITHUB_ID, signedInAt: Date.now() };
        }

        const age =
          Date.now() -
          (typeof token.signedInAt === "number" ? token.signedInAt : NaN);
        return token.sub === ADMIN_GITHUB_ID &&
          age >= 0 &&
          age < ADMIN_SESSION_SECONDS * 1000
          ? token
          : null;
      },
      session({ session, token }) {
        return { expires: session.expires, user: { id: token.sub } };
      },
      redirect() {
        return new URL(ADMIN_PATH, config.origin).href;
      },
    },
    logger: {
      error(error) {
        const code =
          "type" in error && typeof error.type === "string"
            ? error.type
            : "AuthError";
        console.error("[admin-auth]", code);
      },
      warn(code) {
        console.warn("[admin-auth]", code);
      },
    },
  };
}

export function adminAuthForHost(headers: Headers) {
  const config = readAdminConfig();
  if (!config || headers.get("host") !== config.host) return null;

  return {
    origin: config.origin,
    instance: NextAuth(createAdminAuthConfig(config)),
  };
}

export async function hasAdminSession(
  admin: ReturnType<typeof adminAuthForHost>
) {
  if (!admin) return false;

  const session = await admin.instance.auth();
  return session?.user?.id === ADMIN_GITHUB_ID;
}
