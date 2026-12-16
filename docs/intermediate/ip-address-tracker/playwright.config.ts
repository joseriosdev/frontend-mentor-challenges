import { defineConfig, devices } from '@playwright/test'

// Browser tests run against the production build (vite preview), with ipwho.is,
// Google DNS and the map tiles mocked, so they need no network and no API key.
export default defineConfig({
  testDir: 'tests/e2e',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { baseURL: 'http://localhost:4276' },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4276',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
