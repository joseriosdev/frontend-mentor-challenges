import { expect, test, type Page } from '@playwright/test'
import { forecastFixture } from '../../src/test/fixtures.ts'

// Runs against the production build (vite preview, see playwright.config.ts) with every API mocked,
// so nothing hits the network. No geolocation permission → the app starts on Berlin.

const FORECAST = 'https://api.open-meteo.com/v1/forecast**'
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search**'

async function mockApis(page: Page) {
  await page.route(FORECAST, (route) => route.fulfill({ json: forecastFixture }))
  await page.route(GEOCODING, (route) => route.fulfill({ json: { generationtime_ms: 0.1 } }))
}

const metric = (page: Page, label: string) => page.locator('dl > div').filter({ hasText: label }).locator('dd')

// Test 1
test('shows the weather and switches units, kept after a reload', async ({ page }) => {
  await mockApis(page)
  await page.goto('/')

  const today = page.getByRole('region', { name: 'Berlin, Germany' })
  await expect(today).toBeVisible()
  await expect(today).toContainText('20°')
  await expect(metric(page, 'Wind')).toHaveText('14 km/h')
  await expect(metric(page, 'Precipitation')).toHaveText('0 mm')
  await expect(page.getByRole('region', { name: 'Daily forecast' }).getByRole('listitem')).toHaveCount(7)
  await expect(page.getByRole('combobox', { name: 'Day' })).toHaveText('Tuesday')

  await page.getByRole('button', { name: 'Units' }).click()
  await page.getByRole('menuitem', { name: 'Switch to Imperial' }).click()

  await expect(today).toContainText('68°')
  await expect(metric(page, 'Feels Like')).toHaveText('64°')
  await expect(metric(page, 'Wind')).toHaveText('9 mph')
  await expect(metric(page, 'Precipitation')).toHaveText('0 in')
  await expect(page.getByRole('menuitem', { name: 'Switch to Metric' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu', { name: 'Units' })).toBeHidden()

  await page.reload()
  await expect(today).toContainText('68°')
  await expect(metric(page, 'Wind')).toHaveText('9 mph')
  await expect(metric(page, 'Precipitation')).toHaveText('0 in')
})

// Test 3
test('shows the API error page and recovers with Retry', async ({ page }) => {
  let calls = 0
  await page.route(FORECAST, (route) =>
    ++calls === 1 ? route.fulfill({ status: 500, body: 'Server error' }) : route.fulfill({ json: forecastFixture }),
  )
  await page.goto('/')

  const heading = page.getByRole('heading', { name: 'Something went wrong' })
  await expect(heading).toBeVisible()
  await expect(heading).toBeFocused()
  await expect(page.getByRole('heading', { name: 'How’s the sky looking today?' })).toBeHidden()

  await page.getByRole('button', { name: 'Retry' }).click()
  const today = page.getByRole('region', { name: 'Berlin, Germany' })
  await expect(today).toBeVisible()
  await expect(today).toContainText('20°')
  await expect(heading).toBeHidden()
})
