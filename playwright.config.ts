import { defineConfig } from "@playwright/test";

import { adminQaEnv, adminQaOrigin } from "./test/fixtures/admin";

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
      env: { ADMIN_AUTH_ENABLED: "false" },
    },
    {
      command: "bun run start --hostname 127.0.0.1 --port 4183",
      url: adminQaOrigin,
      timeout: 45_000,
      reuseExistingServer: false,
      env: adminQaEnv,
    },
  ],
});
