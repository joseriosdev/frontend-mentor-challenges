import { defineConfig, devices } from '@playwright/test';

const URL = 'http://localhost:4284';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: URL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Tests run against the production build, like the deployed page
  webServer: {
    command: 'npm run build && npm run preview',
    url: URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
