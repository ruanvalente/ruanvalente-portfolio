// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type GitHub from "next-auth/providers/github";

import {
  createAdminAuthConfig,
  adminAuthForHost,
  hasAdminSession,
} from "./auth";
import {
  ADMIN_GITHUB_ID,
  ADMIN_SESSION_SECONDS,
  readAdminConfig,
} from "./config";

const stubs = vi.hoisted(() => ({ auth: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next-auth", () => ({ default: () => ({ auth: stubs.auth }) }));

const env = {
  ...process.env,
  VERCEL: undefined,
  VERCEL_ENV: undefined,
  ADMIN_AUTH_ENABLED: "true",
  AUTH_URL: "https://portfolio.example",
  AUTH_SECRET: "test-only-value-not-used-in-any-real-session",
  AUTH_GITHUB_ID: "test-client",
  AUTH_GITHUB_SECRET: "test-client-secret",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  stubs.auth.mockReset();
});

describe("admin auth configuration", () => {
  it.each([
    { ADMIN_AUTH_ENABLED: undefined },
    { AUTH_GITHUB_SECRET: undefined },
    { AUTH_SECRET: "too-short" },
    { VERCEL: "1", VERCEL_ENV: "preview" },
    { VERCEL: "1", VERCEL_ENV: undefined },
    {
      VERCEL: "1",
      VERCEL_ENV: "production",
      AUTH_URL: "http://localhost:3000",
    },
    { AUTH_URL: "http://not-loopback.example" },
    { AUTH_URL: "https://portfolio.example/callback" },
    { AUTH_URL: "https://name:pass@portfolio.example" },
    { AUTH_URL: "not-an-origin" },
  ])(
    "does not enable an incomplete or unsafe configuration: %j",
    (overrides) => {
      expect(readAdminConfig({ ...env, ...overrides })).toBeNull();
    }
  );

  it("configures the exact origin and production cookie attributes", () => {
    const config = readAdminConfig({
      ...env,
      VERCEL: "1",
      VERCEL_ENV: "production",
    })!;
    expect(config).toMatchObject({
      origin: "https://portfolio.example",
      secure: true,
    });
    expect(createAdminAuthConfig(config).cookies?.sessionToken).toEqual({
      name: "__Host-portfolio-admin.session",
      options: { secure: true, httpOnly: true, sameSite: "lax", path: "/" },
    });
    expect(
      readAdminConfig({ ...env, AUTH_URL: "http://127.0.0.1:4173" })?.secure
    ).toBe(false);
  });
});

const authConfig = createAdminAuthConfig(readAdminConfig(env)!);
const callbacks = authConfig.callbacks!;
const owner = {
  type: "oauth",
  provider: "github",
  providerAccountId: ADMIN_GITHUB_ID,
} as const;

describe("admin authentication and guard", () => {
  it("checks the GitHub numeric profile ID and never the username", async () => {
    const signIn = callbacks.signIn!;
    expect(
      await signIn({
        user: {},
        account: owner,
        profile: { login: "new-name", id: ADMIN_GITHUB_ID },
      })
    ).toBe(true);
    expect(
      await signIn({
        user: {},
        account: { ...owner, providerAccountId: "222" },
        profile: { login: "ruanvalente", id: "222" },
      })
    ).toBe(false);
    expect(
      await signIn({
        user: {},
        account: owner,
        profile: { login: "ruanvalente" },
      })
    ).toBe(false);
    expect(await signIn({ user: {}, account: null })).toBe(false);
  });

  it("retains no provider tokens and imposes a fixed one-hour deadline", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const jwt = callbacks.jwt!;
    const input = { user: {}, token: { name: "owner" } };
    const token = await jwt({
      ...input,
      account: { ...owner, access_token: "private-test-value" },
    });
    expect(token).toEqual({ sub: ADMIN_GITHUB_ID, signedInAt: 1_000_000 });
    expect(
      await jwt({ ...input, account: { ...owner, providerAccountId: "222" } })
    ).toBeNull();
    expect(await jwt({ ...input, token: { ...token, sub: "222" } })).toBeNull();
    expect(await jwt({ ...input, token: { sub: ADMIN_GITHUB_ID } })).toBeNull();
    expect(
      await jwt({ ...input, token: { ...token, signedInAt: 1_000_001 } })
    ).toBeNull();
    expect(await jwt({ ...input, token: token! })).toEqual(token);
    vi.mocked(Date.now).mockReturnValue(
      1_000_000 + ADMIN_SESSION_SECONDS * 1000
    );
    expect(await jwt({ ...input, token: token! })).toBeNull();
    const session = { expires: "future" };
    const params = { session, token } as Parameters<
      NonNullable<typeof callbacks.session>
    >[0];
    expect(await callbacks.session!(params)).toEqual({
      expires: "future",
      user: { id: ADMIN_GITHUB_ID },
    });
    expect(
      await callbacks.redirect!({
        url: "https://other.example",
        baseUrl: env.AUTH_URL,
      })
    ).toBe("https://portfolio.example/admin");
  });

  it("does not trust alternate hosts or sessions without the owner identity", async () => {
    for (const name of [
      "VERCEL",
      "VERCEL_ENV",
      "ADMIN_AUTH_ENABLED",
      "AUTH_URL",
      "AUTH_SECRET",
      "AUTH_GITHUB_ID",
      "AUTH_GITHUB_SECRET",
    ] as const) {
      vi.stubEnv(name, env[name]);
    }
    expect(
      adminAuthForHost(
        new Headers({
          host: "preview.example",
          "x-forwarded-host": "portfolio.example",
        })
      )
    ).toBeNull();
    expect(await hasAdminSession(null)).toBe(false);
    const admin = adminAuthForHost(new Headers({ host: "portfolio.example" }));
    expect(admin).not.toBeNull();
    stubs.auth
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ user: { id: "222" } })
      .mockResolvedValueOnce({ user: { id: ADMIN_GITHUB_ID } });
    expect(await hasAdminSession(admin)).toBe(false);
    expect(await hasAdminSession(admin)).toBe(false);
    expect(await hasAdminSession(admin)).toBe(true);
  });

  it("uses GitHub only for identity, with state and PKCE checks", async () => {
    const provider = authConfig.providers[0] as ReturnType<typeof GitHub>;
    const options = provider.options as {
      checks: string[];
      authorization: { params: { scope: string } };
      userinfo: {
        request(input: { tokens: { access_token: string } }): Promise<unknown>;
      };
      profile(input: { id: number }): unknown;
    };
    expect(options.checks).toEqual(["state", "pkce"]);
    expect(options.authorization.params.scope).toBe("");
    const request = options.userinfo.request;
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          id: +ADMIN_GITHUB_ID,
          email: "unused@example.invalid",
          login: "unused",
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ id: "not-a-number" }));
    vi.stubGlobal("fetch", fetcher);
    const input = { tokens: { access_token: "test-token" } };
    expect(await request(input)).toEqual({ id: ADMIN_GITHUB_ID });
    expect(options.profile({ id: +ADMIN_GITHUB_ID })).toEqual({
      id: ADMIN_GITHUB_ID,
    });
    await expect(request(input)).rejects.toThrow("GitHub profile unavailable");
    await expect(request(input)).rejects.toThrow("Invalid GitHub account ID");
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/user",
      expect.objectContaining({ redirect: "error", cache: "no-store" })
    );
  });
});
