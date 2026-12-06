import { defineConfig, devices } from '@playwright/test';

// The demo on the dev server, with a stand-in for WebMCP's `document.modelContext`. `PW_PORT` moves it, to run beside a
// server that holds 4902.
const port = Number(process.env.PW_PORT ?? 4902);

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.e2e.ts',
  workers: 2,
  use: {
    baseURL: `http://localhost:${port}`,
    ...devices['Desktop Chrome'],
    ...(process.env.PW_CHROMIUM ? { launchOptions: { executablePath: process.env.PW_CHROMIUM } } : {}),
  },
  webServer: { command: `npm run tokens && vite --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: false },
});
