import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.{test,spec}.{ts,tsx}"],
    testTimeout: 15000,
    coverage: {
      enabled: process.env.CI === "true",
      provider: "v8",
      include: [
        "{app,components,constants,context,lib}/**/*.{ts,tsx}",
        "scripts/**/*.mjs",
      ],
      exclude: ["**/*.{test,spec}.{ts,tsx}"],
      reporter: ["text", "html", "json-summary"],
      thresholds: {
        statements: 90,
        branches: 80,
        functions: 90,
        lines: 90,
        "app/**/*.{ts,tsx}": {
          statements: 85,
          lines: 85,
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": rootDir,
    },
  },
});
