import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { baseURL: 'http://localhost:4275' },
  // Tests run against the production build, the same files Netlify serves
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4275',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
