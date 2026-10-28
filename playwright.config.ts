import { loadEnvFile } from "node:process";

import { defineConfig, devices } from "@playwright/test";

try {
  loadEnvFile(".env");
} catch {
  // No .env: CI sets the environment in the workflow.
}

const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Optional: point at a preinstalled Chromium instead of the one
        // `playwright install` downloads (useful in sandboxes and containers).
        launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
          ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
          : {},
      },
    },
  ],
  // Tests run against the production build, the same server.js the Docker
  // image runs, so `pnpm build` must have run first.
  webServer: {
    command: "node scripts/start-standalone.mjs",
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      PORT: String(port),
      HOSTNAME: "127.0.0.1",
      // Magic links are bound to this origin, so it must be the test server's,
      // not .env's dev port. CI has no auth secret; a fixed one is fine here.
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET ?? "e2e-only-secret-0123456789abcdef",
      // This is a production build, which otherwise refuses to send links
      // while no email provider is chosen (src/server/auth.ts).
      MAGIC_LINK_DELIVERY: "console",
    },
  },
});
