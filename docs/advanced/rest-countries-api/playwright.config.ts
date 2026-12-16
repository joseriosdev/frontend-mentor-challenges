import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4282',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Tests run against the production build, served by `vite preview`
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4282',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
