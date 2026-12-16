import type { Page } from '@playwright/test'

// ipwho.is responses, in the shape the app asks for (?fields=...)
export const brooklyn = {
  success: true,
  ip: '192.212.174.101',
  city: 'Brooklyn',
  region: 'New York',
  postal: '10001',
  latitude: 40.6501,
  longitude: -73.9496,
  timezone: { utc: '-05:00' },
  connection: { isp: 'SpaceX Starlink' },
}

export const mountainView = {
  success: true,
  ip: '142.250.185.78',
  city: 'Mountain View',
  region: 'California',
  postal: '94043',
  latitude: 37.4224,
  longitude: -122.0842,
  timezone: { utc: '-08:00' },
  connection: { isp: 'Google LLC' },
}

// Google DNS-over-HTTPS answer for google.com
const googleDns = { Status: 0, Answer: [{ name: 'google.com.', type: 1, data: mountainView.ip }] }

// 1×1 transparent PNG for every map tile
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

/**
 * Mocks ipwho.is (answered by path), Google DNS (google.com resolves, anything else is NXDOMAIN)
 * and the OpenStreetMap tiles, so the tests need no network. Returns every API request URL.
 * `ipwho` adds or replaces answers by path, e.g. { '/10.0.0.1': { success: false, message: 'Reserved range' } }.
 */
export async function mockApis(page: Page, ipwho: Record<string, unknown> = {}): Promise<URL[]> {
  const requests: URL[] = []
  const answers: Record<string, unknown> = { '/': brooklyn, [`/${mountainView.ip}`]: mountainView, ...ipwho }

  await page.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PNG }),
  )
  await page.route('https://dns.google/resolve**', (route) => {
    const url = new URL(route.request().url())
    requests.push(url)
    route.fulfill({ json: url.searchParams.get('name') === 'google.com' ? googleDns : { Status: 3 } })
  })
  await page.route('https://ipwho.is/**', (route) => {
    const url = new URL(route.request().url())
    requests.push(url)
    const answer = answers[decodeURIComponent(url.pathname)]
    route.fulfill({ json: answer ?? { success: false, message: 'Invalid IP address' } })
  })
  return requests
}

/** "ipwho.is/", "dns.google/resolve", ...: easy to compare in assertions. */
export const paths = (requests: URL[]) => requests.map((url) => url.host + url.pathname)
