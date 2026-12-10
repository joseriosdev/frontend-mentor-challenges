import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the production build in dist/, the same files Netlify serves.
// Port 4273, not 4173: a showcase server (npx serve docs -l 4173) may already be running, and
// reuseExistingServer would then test the showcase instead of this app.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4273',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npx serve dist -l 4273',
    url: 'http://localhost:4273',
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
