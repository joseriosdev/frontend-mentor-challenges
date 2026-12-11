import { defineConfig, devices } from '@playwright/test'

// Browser tests run against the production build in dist/, the same files Netlify serves.
// Port 4274 with --strictPort: other projects in this repo use 4173 (showcase) and 4273
// (calculator), and reuseExistingServer must never pick up one of those by mistake.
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
    command: 'npm run build && npx vite preview --port 4274 --strictPort',
    url: 'http://localhost:4274',
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
})
