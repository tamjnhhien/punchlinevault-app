import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3200);
const base = process.env.PAGES_BASE_PATH ?? "/punchlinevault-app";

/** Tests of the static GitHub Pages demo. No database involved. */
export default defineConfig({
  testDir: "tests/pages",
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}${base}/`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node scripts/serve-pages.mjs",
    url: `http://localhost:${port}${base}/`,
    env: { PORT: String(port), PAGES_BASE_PATH: base },
  },
});
