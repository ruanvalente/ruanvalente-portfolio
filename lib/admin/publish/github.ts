import "server-only";

import { sign } from "node:crypto";

export const EDITORIAL_OWNER = "ruanvalente";
const repo = "ruanvalente-portfolio";
export const EDITORIAL_REPO = `${EDITORIAL_OWNER}/${repo}`;
const api = "https://api.github.com";

export function publisherConfig(env: NodeJS.ProcessEnv = process.env) {
  if (
    env.ADMIN_PUBLISH_ENABLED !== "true" ||
    (env.VERCEL && env.VERCEL_ENV !== "production")
  )
    return null;

  const {
    ADMIN_PUBLISH_APP_ID: appId,
    ADMIN_PUBLISH_INSTALLATION_ID: installationId,
    ADMIN_PUBLISH_PRIVATE_KEY: privateKey,
  } = env;
  if (!appId || !installationId || !privateKey) return null;
  if (!/^\d+$/.test(appId) || !/^\d+$/.test(installationId)) return null;

  return {
    appId,
    installationId,
    privateKey: privateKey.replaceAll("\\n", "\n"),
  };
}

type PublisherConfig = NonNullable<ReturnType<typeof publisherConfig>>;

class GitHubError extends Error {
  constructor(readonly status: number) {
    super("GitHub editorial request failed");
  }
}

function appJwt({ appId, privateKey }: PublisherConfig) {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "RS256", typ: "JWT" });
  const claims = encode({ iat: now - 60, exp: now + 300, iss: appId });
  const unsigned = `${header}.${claims}`;
  const signature = sign("RSA-SHA256", Buffer.from(unsigned), privateKey);
  return `${unsigned}.${signature.toString("base64url")}`;
}

async function github<T>(
  path: string,
  token: string | null,
  method = "GET",
  data?: unknown
): Promise<T> {
  const response = await fetch(`${api}${path}`, {
    method,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
    headers: {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2026-03-10",
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) throw new GitHubError(response.status);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export type EditorialGitHub = {
  get<T>(path: string): Promise<T>;
  find<T>(path: string): Promise<T | null>;
  post<T>(path: string, body: unknown): Promise<T>;
};

export async function withEditorialGitHub<T>(
  config: PublisherConfig,
  run: (client: EditorialGitHub) => Promise<T>,
  mode: "publish" | "review" = "publish"
) {
  const permissions =
    mode === "review"
      ? { pull_requests: "read" }
      : { contents: "write", pull_requests: "write" };
  const { token } = await github<{ token: string }>(
    `/app/installations/${config.installationId}/access_tokens`,
    appJwt(config),
    "POST",
    {
      repositories: [repo],
      permissions,
    }
  );
  if (typeof token !== "string" || !token)
    throw new Error("Missing installation token");

  const prefix = `/repos/${EDITORIAL_REPO}`;
  const get = <R>(path: string) => github<R>(prefix + path, token);
  const client: EditorialGitHub = {
    get,
    async find<R>(path: string) {
      try {
        return await get<R>(path);
      } catch (error) {
        if (error instanceof GitHubError && error.status === 404) return null;
        throw error;
      }
    },
    post: (path, data) => github(prefix + path, token, "POST", data),
  };

  try {
    return await run(client);
  } finally {
    // Revocation must not hide a confirmed PR if GitHub is temporarily unavailable.
    await github("/installation/token", token, "DELETE").catch(() => undefined);
  }
}

// Both endpoints expose public metadata for this fixed repository.
export function readPublicEditorialStatus<T>(path: string) {
  return github<T>(`/repos/${EDITORIAL_REPO}${path}`, null);
}
