import { expect, test, type Page } from '@playwright/test';

const SHORT_URL = 'https://is.gd/abc123';

/**
 * Answers every is.gd request with a fixed short link, so the tests never hit the real
 * API (rate limit, network). The response is cross-origin, so it needs the CORS header
 * the real is.gd sends. Returns a getter for the number of requests made.
 */
async function mockIsGd(page: Page) {
  let requests = 0;
  await page.route('https://is.gd/create.php**', (route) => {
    requests++;
    return route.fulfill({
      json: { shorturl: SHORT_URL },
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  return () => requests;
}

async function shorten(page: Page, url: string) {
  await page.getByLabel('URL to shorten').fill(url);
  await page.getByLabel('URL to shorten').press('Enter');
  await expect(page.getByRole('link', { name: SHORT_URL })).toBeVisible();
}

test('an empty submit shows an error and sends nothing', async ({ page }) => {
  const requestCount = await mockIsGd(page);
  await page.goto('./');

  await page.getByRole('button', { name: 'Shorten It!' }).click();

  await expect(page.getByText('Please add a link')).toBeVisible();
  await expect(page.getByLabel('URL to shorten')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('list', { name: 'Your shortened links' })).toHaveCount(0);
  expect(requestCount()).toBe(0);
});

test('a shortened link is listed and still there after a reload', async ({ page }) => {
  await mockIsGd(page);
  await page.goto('./');

  await shorten(page, 'www.frontendmentor.io');

  const list = page.getByRole('list', { name: 'Your shortened links' });
  await expect(list.getByText('https://www.frontendmentor.io/')).toBeVisible();
  await expect(page.getByLabel('URL to shorten')).toHaveValue('');

  await page.reload();
  await expect(list.getByText('https://www.frontendmentor.io/')).toBeVisible();
  await expect(list.getByRole('link', { name: SHORT_URL })).toBeVisible();
});

test('copy puts the short link on the clipboard in one click', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockIsGd(page);
  await page.goto('./');
  await shorten(page, 'https://www.frontendmentor.io');

  await page.getByRole('button', { name: /^Copy/ }).click();

  await expect(page.getByRole('button', { name: /^Copied!/ })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SHORT_URL);
  // The "Copied!" state goes back to "Copy" after 2 seconds
  await expect(page.getByRole('button', { name: /^Copy https/ })).toBeVisible({ timeout: 4000 });
});
