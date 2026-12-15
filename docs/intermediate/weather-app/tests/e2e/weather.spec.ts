import { expect, test, type Page } from '@playwright/test'
import { emptySearchFixture, forecastFixture, londonSearchFixture } from '../../src/test/fixtures.ts'

// Runs against the production build (vite preview, see playwright.config.ts) with every API mocked,
// so nothing hits the network. No geolocation permission → the app starts on Berlin.

const FORECAST = 'https://api.open-meteo.com/v1/forecast**'
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search**'

async function mockApis(page: Page) {
  await page.route(FORECAST, (route) => route.fulfill({ json: forecastFixture }))
  // Geocoding answers by query: 'zzqx' matches nothing, anything else gets the London results
  await page.route(GEOCODING, (route) => {
    const name = new URL(route.request().url()).searchParams.get('name') ?? ''
    return route.fulfill({ json: name.startsWith('zz') ? emptySearchFixture : londonSearchFixture })
  })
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

// Test 2
test('searches a city, changes the day, and shows no results for an unknown place', async ({ page }) => {
  await mockApis(page)
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Berlin, Germany' })).toBeVisible()

  // Suggestions: type, then pick London from the list (and check the forecast used its coordinates)
  const search = page.getByRole('combobox', { name: 'Search for a place' })
  await search.pressSequentially('Lon')
  const forecastRequest = page.waitForRequest(FORECAST)
  await page.getByRole('option', { name: /London, United Kingdom/ }).click()
  const url = new URL((await forecastRequest).url())
  expect(url.searchParams.get('latitude')).toBe('51.50853')
  expect(url.searchParams.get('longitude')).toBe('-0.12574')
  await expect(page.getByRole('region', { name: 'London, United Kingdom' })).toBeVisible()

  // Another day lists its hours from midnight
  await page.getByRole('combobox', { name: 'Day' }).click()
  await page.getByRole('option').nth(2).click()
  await expect(page.getByRole('list', { name: 'Hours' }).getByRole('listitem').first()).toContainText('12 AM')

  // Submitting an unknown place replaces the results with the message
  await search.fill('zzqx')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  // The text is there twice on purpose: on screen, and in the status region for screen readers
  await expect(page.getByRole('paragraph').filter({ hasText: 'No search result found!' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('No search result found!')
  await expect(page.getByRole('region', { name: 'Daily forecast' })).toBeHidden()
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
