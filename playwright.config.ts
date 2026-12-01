import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-android",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_APP_URL: BASE_URL,
      NEXT_PUBLIC_SITE_NAME: "Brown Sugar Hotel",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/brownsugar_test",
      SESSION_SECRET: "e2e-session-secret-minimum-32-characters-long-val",
      CSRF_SECRET: "e2e-csrf-secret-minimum-32-characters-long-val-01",
      RATE_LIMIT_MAX_REQUESTS: "10",
      RATE_LIMIT_WINDOW_SECONDS: "60",
      ADMIN_BOOTSTRAP_EMAIL: "owner@brownsugarhotel.com",
      ADMIN_BOOTSTRAP_PASSWORD: "BrownSugarDev#2026",
    },
  },
});
