export const ADMIN_PATH = "/admin";
export const ADMIN_COPY_PATH = `${ADMIN_PATH}/textos`;
export const ADMIN_HELP_PATH = `${ADMIN_PATH}/ajuda`;
export const ADMIN_EXPERIENCES_PATH = `${ADMIN_PATH}/experiencias`;
export const ADMIN_PROFILE_PATH = `${ADMIN_PATH}/perfil`;
export const ADMIN_PROJECTS_PATH = `${ADMIN_PATH}/projetos`;
export const ADMIN_TECHNOLOGIES_PATH = `${ADMIN_PATH}/tecnologias`;
export const ADMIN_PUBLICATIONS_PATH = `${ADMIN_PATH}/publicacoes`;
export const ADMIN_RESUMES_PATH = `${ADMIN_PATH}/curriculos`;
export const ADMIN_SEO_PATH = `${ADMIN_PATH}/seo`;
export const ADMIN_LAYOUT_HEADER = "x-portfolio-admin-layout";
export const ADMIN_AUTH_PATH = "/api/admin/auth";
export const ADMIN_GITHUB_ID = "6674232";
export const ADMIN_SESSION_SECONDS = 60 * 60;

export function readAdminConfig(env: NodeJS.ProcessEnv = process.env) {
  if (
    env.ADMIN_AUTH_ENABLED !== "true" ||
    (env.VERCEL && env.VERCEL_ENV !== "production")
  ) {
    return null;
  }

  const {
    AUTH_URL: origin,
    AUTH_SECRET: secret,
    AUTH_GITHUB_ID: clientId,
    AUTH_GITHUB_SECRET: clientSecret,
  } = env;

  if (!origin || !secret || secret.length < 32 || !clientId || !clientSecret) {
    return null;
  }

  try {
    const url = new URL(origin);
    const loopback =
      !env.VERCEL &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname);

    if (url.origin !== origin || (!loopback && url.protocol !== "https:")) {
      return null;
    }

    return {
      origin,
      host: url.host,
      secure: !loopback,
      secret,
      clientId,
      clientSecret,
    };
  } catch {
    return null;
  }
}

export function adminHeaders() {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
  };
}
