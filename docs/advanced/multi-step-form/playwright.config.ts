import { defineConfig, devices } from '@playwright/test'

// Browser tests run against the production build in dist/, the same files Netlify serves.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4277',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4277',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
})
