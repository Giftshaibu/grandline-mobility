import { defineConfig, devices } from "@playwright/test";
const port = process.env["PLAYWRIGHT_PORT"] ?? "4302";
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 1,
  timeout: 60_000,
  globalTimeout: 10 * 60_000,
  expect: { timeout: 10000 },
  use: { actionTimeout: 15_000, baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: [
    {
      command: `node --env-file-if-exists=.env node_modules/nitro/dist/cli/index.mjs preview --host=127.0.0.1 --port=${port}`,
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180000,
    },
    {
      command:
        "node node_modules/vite/bin/vite.js build --config e2e/application.vite.config.ts && node node_modules/.cache/grandline-e2e-applications/.output/server/index.mjs",
      url: `http://127.0.0.1:${process.env.PLAYWRIGHT_APPLICATION_PORT ?? "4402"}`,
      env: {
        NITRO_PRESET: "node-server",
        VITE_MOBILITY_LIVE: "true",
        VITE_API_BASE_URL: "http://127.0.0.1:9",
        VITE_CLERK_PUBLISHABLE_KEY: "",
        CLERK_SECRET_KEY: "",
        HOST: "127.0.0.1",
        PORT: process.env.PLAYWRIGHT_APPLICATION_PORT ?? "4402",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 180000,
    },
  ],
});
