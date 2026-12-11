import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the production build in dist/, the same files Netlify serves.
// Port 4274, not 4173 (showcase) or 4273 (calculator app): reuseExistingServer would otherwise
// test whatever another project left running on that port.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4274',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npx serve dist -l 4274',
    url: 'http://localhost:4274',
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
