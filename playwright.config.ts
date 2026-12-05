import { defineConfig } from "@playwright/test";

/**
 * End-to-end and visual checks (e2e/). Chromium only, headless, with WebGL on SwiftShader
 * so the film renders the same on a CI runner with no GPU.
 *
 *   pnpm build && pnpm test:e2e
 *
 * Screenshots land in qa/shots/ (uploaded as a CI artifact, not committed).
 */
const PORT = 3123;
const LEGACY_PORT = 4310;

export default defineConfig({
  testDir: "e2e",
  outputDir: "qa/shots/test-results",
  // SwiftShader renders the film in software: slow, so generous timeouts
  timeout: 240_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: process.env.CI ? 1 : 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "qa/shots/results.json" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: "chromium",
    headless: true,
    viewport: { width: 1400, height: 800 },
    deviceScaleFactor: 1,
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure",
  },
  webServer: [
    { command: `pnpm exec next start -p ${PORT}`, url: `http://localhost:${PORT}/`, reuseExistingServer: !process.env.CI, timeout: 120_000 },
    {
      command: "pnpm exec tsx scripts/legacy-server.ts",
      url: `http://localhost:${LEGACY_PORT}/index.html`,
      env: { LEGACY_PORT: String(LEGACY_PORT) },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
