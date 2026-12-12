export const adminQaOrigin = "http://127.0.0.1:4183";

export const adminQaEnv = {
  VERCEL: "",
  VERCEL_ENV: "",
  ADMIN_AUTH_ENABLED: "true",
  AUTH_URL: adminQaOrigin,
  AUTH_SECRET: "fake-for-loopback-only-never-use-outside-browser-tests",
  AUTH_GITHUB_ID: "local-qa-client",
  AUTH_GITHUB_SECRET: "fake-for-loopback-only-not-a-github-credential",
};
