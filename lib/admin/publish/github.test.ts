// @vitest-environment node
import { generateKeyPairSync, verify } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import { publisherConfig, withEditorialGitHub } from "./github";

vi.mock("server-only", () => ({}));

const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const env = {
  NODE_ENV: "test" as const,
  ADMIN_PUBLISH_ENABLED: "true",
  ADMIN_PUBLISH_APP_ID: "42",
  ADMIN_PUBLISH_INSTALLATION_ID: "43",
  ADMIN_PUBLISH_PRIVATE_KEY: pem.replaceAll("\n", "\\n"),
};

afterEach(() => vi.unstubAllGlobals());

describe("editorial installation credentials", () => {
  it("keeps the publisher disabled unless explicitly configured, including on Vercel previews", () => {
    expect(publisherConfig({ NODE_ENV: "test" })).toBeNull();
    expect(
      publisherConfig({ ...env, VERCEL: "1", VERCEL_ENV: "preview" })
    ).toBeNull();
    expect(
      publisherConfig({ ...env, ADMIN_PUBLISH_APP_ID: undefined })
    ).toBeNull();
    expect(
      publisherConfig({ ...env, ADMIN_PUBLISH_INSTALLATION_ID: "abc" })
    ).toBeNull();
    expect(
      publisherConfig({ ...env, VERCEL: "1", VERCEL_ENV: "production" })
        ?.privateKey
    ).toBe(pem);
  });

  it("signs an expiring JWT, restricts the token to one repo, and revokes it after use", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ token: "synthetic-installation-token" })
      )
      .mockResolvedValueOnce(Response.json({ counts: 1 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetcher);
    const result = await withEditorialGitHub(publisherConfig(env)!, (github) =>
      github.get("/pulls")
    );
    expect(result).toEqual({ counts: 1 });
    const [
      [tokenUrl, tokenRequest],
      [repoUrl, repoRequest],
      [revokeUrl, revokeRequest],
    ] = fetcher.mock.calls;
    expect(tokenUrl).toBe(
      "https://api.github.com/app/installations/43/access_tokens"
    );
    expect(JSON.parse(tokenRequest.body)).toEqual({
      repositories: ["ruanvalente-portfolio"],
      permissions: { contents: "write", pull_requests: "write" },
    });
    const [header, claims, signature] =
      tokenRequest.headers.Authorization.slice(7).split(".");
    expect(
      verify(
        "RSA-SHA256",
        Buffer.from(`${header}.${claims}`),
        pair.publicKey,
        Buffer.from(signature, "base64url")
      )
    ).toBe(true);
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({
      alg: "RS256",
      typ: "JWT",
    });
    const times = JSON.parse(Buffer.from(claims, "base64url").toString());
    expect(times.iss).toBe("42");
    expect(times.exp - times.iat).toBe(360);
    expect(tokenRequest.redirect).toBe("error");
    expect(repoUrl).toBe(
      "https://api.github.com/repos/ruanvalente/ruanvalente-portfolio/pulls"
    );
    expect(repoRequest.headers.Authorization).toBe(
      "Bearer synthetic-installation-token"
    );
    expect(revokeUrl).toBe("https://api.github.com/installation/token");
    expect(revokeRequest.method).toBe("DELETE");
  });

  it("does not request write permissions to check a review", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ token: "only-read-fixture" }))
      .mockResolvedValueOnce(Response.json({ fixture: true }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(
      withEditorialGitHub(
        publisherConfig(env)!,
        (client) => client.get("/pulls/123"),
        "review"
      )
    ).resolves.toEqual({ fixture: true });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      repositories: ["ruanvalente-portfolio"],
      permissions: { pull_requests: "read" },
    });
  });

  it("treats only 404 as absent and still revokes when the publisher cannot proceed", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ token: "synthetic-installation-token" })
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockRejectedValueOnce(new Error("Unavailable fixture"));
    vi.stubGlobal("fetch", fetcher);
    await expect(
      withEditorialGitHub(publisherConfig(env)!, async (github) => {
        expect(await github.find("/git/ref/heads/example")).toBeNull();
        return github.find("/git/ref/heads/example");
      })
    ).rejects.toMatchObject({ status: 403 });
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
});
