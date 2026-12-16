import { expect, test, type Page } from '@playwright/test'
import { brooklyn, mockApis, mountainView, paths } from './fixtures.ts'

const resultCard = (page: Page) => page.getByRole('region', { name: 'Search result' })
const searchBox = (page: Page) => page.getByLabel('Search for any IP address or domain')
const pin = (page: Page) => page.locator('.leaflet-marker-icon')

test('shows the visitor’s own IP, location and pin on load', async ({ page }) => {
  const requests = await mockApis(page)
  await page.goto('/')

  const card = resultCard(page)
  await expect(card).toContainText('192.212.174.101')
  await expect(card).toContainText('Brooklyn, New York 10001')
  await expect(card).toContainText('UTC -05:00')
  await expect(card).toContainText('SpaceX Starlink')
  await expect(pin(page)).toHaveCount(1)
  await expect(pin(page)).toBeVisible()
  // One lookup, for the caller's own IP: no IP in the path (production build, no StrictMode double call)
  expect(paths(requests)).toEqual(['ipwho.is/'])
})

test('searching a domain resolves it with DNS, then looks up its IP', async ({ page }) => {
  const requests = await mockApis(page)
  await page.goto('/')
  await expect(resultCard(page)).toContainText(brooklyn.ip)

  await searchBox(page).fill('google.com')
  await searchBox(page).press('Enter')

  await expect(resultCard(page)).toContainText(mountainView.ip)
  await expect(resultCard(page)).toContainText('Mountain View, California 94043')
  expect(paths(requests)).toEqual(['ipwho.is/', 'dns.google/resolve', `ipwho.is/${mountainView.ip}`])
  expect(requests[1].searchParams.get('name')).toBe('google.com')
  await expect(pin(page)).toBeVisible()
  await expect(pin(page)).toHaveAttribute('alt', new RegExp(mountainView.ip))
})

test('invalid input never calls the API, and an API error keeps the last location', async ({ page }) => {
  const requests = await mockApis(page, { '/10.0.0.1': { success: false, message: 'Reserved range' } })
  await page.goto('/')
  await expect(resultCard(page)).toContainText(brooklyn.ip)

  await searchBox(page).fill('999.1.1.1')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByRole('alert')).toHaveText(/Enter a valid IP address/)
  await expect(searchBox(page)).toHaveAttribute('aria-invalid', 'true')
  expect(requests).toHaveLength(1) // still only the first-load lookup

  // ipwho.is reports this inside an HTTP 200: { success: false, message: 'Reserved range' }
  await searchBox(page).fill('10.0.0.1')
  await searchBox(page).press('Enter')
  await expect(resultCard(page)).toContainText('That is a private or reserved IP address')
  await expect(pin(page)).toBeVisible()
  await expect(pin(page)).toHaveAttribute('alt', new RegExp(brooklyn.ip)) // the map kept the last good result
})
