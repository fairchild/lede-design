import { defineConfig, devices } from '@playwright/test';

// The built app on Next's own server. `PW_PORT` moves it, to run beside a server that holds 4905.
const port = Number(process.env.PW_PORT ?? 4905);

export default defineConfig({
  testDir: 'tests',
  workers: 2,
  use: {
    baseURL: `http://localhost:${port}`,
    ...devices['Desktop Chrome'],
    ...(process.env.PW_CHROMIUM ? { launchOptions: { executablePath: process.env.PW_CHROMIUM } } : {}),
  },
  webServer: { command: `npx next start --port ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false },
});
