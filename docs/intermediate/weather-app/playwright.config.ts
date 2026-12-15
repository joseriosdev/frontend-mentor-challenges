import { defineConfig, devices } from '@playwright/test'

// Browser tests run against the production build (vite preview), with every API mocked.
// Contexts get no geolocation permission, so the app always starts on Berlin.
export default defineConfig({
  testDir: 'tests/e2e',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { baseURL: 'http://localhost:4279' },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4279',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
