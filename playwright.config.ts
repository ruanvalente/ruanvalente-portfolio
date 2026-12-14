import { generateKeyPairSync } from "node:crypto";
import { defineConfig } from "@playwright/test";

import { adminQaEnv, adminQaOrigin } from "./test/fixtures/admin";

const fixtureKey = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
}).privateKey;

const baseURL = "http://127.0.0.1:4173";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: "./test/e2e",
  testMatch: "**/*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  timeout: 30_000,
  use: {
    baseURL,
    browserName: "chromium",
    viewport: { width: 1280, height: 720 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    ...(executablePath && { launchOptions: { executablePath } }),
  },
  webServer: [
    {
      command: "bun run start --hostname 127.0.0.1 --port 4173",
      url: baseURL,
      timeout: 45_000,
      reuseExistingServer: false,
      env: { ADMIN_AUTH_ENABLED: "false", SHOWCASE_3D_SPIKE: "1" },
    },
    {
      command: "bun run start --hostname 127.0.0.1 --port 4183",
      url: adminQaOrigin,
      timeout: 45_000,
      reuseExistingServer: false,
      env: {
        ...adminQaEnv,
        NODE_OPTIONS: "--import ./test/fixtures/mock-draft-blob.mjs",
        VERCEL_BLOB_API_URL: `${adminQaOrigin}/fake-blob`,
        ADMIN_DRAFT_BLOB_TOKEN: "vercel_blob_rw_draftfixture_local-only",
        ADMIN_DRAFT_BASE_SHA: "a".repeat(40),
        VERCEL_ENV: "production",
        VERCEL_GIT_COMMIT_SHA: "a".repeat(40),
        ADMIN_PUBLISH_ENABLED: "true",
        ADMIN_PUBLISH_APP_ID: "42",
        ADMIN_PUBLISH_INSTALLATION_ID: "43",
        ADMIN_PUBLISH_PRIVATE_KEY: fixtureKey,
      },
    },
  ],
});
