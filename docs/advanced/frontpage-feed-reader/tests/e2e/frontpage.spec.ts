import { expect, test, type Page } from '@playwright/test';
import { mockFeedProxy, NOW } from './mock-proxy.ts';

// UTC: day groups ("Today", "Yesterday") don't depend on the machine's timezone
test.use({ timezoneId: 'UTC' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await mockFeedProxy(page);
});

/** The number in "47 unread" next to the view's h1. */
async function toolbarUnread(page: Page): Promise<number> {
  const text = await page.getByRole('main').getByText(/^\d+ unread$/).textContent();
  return Number(text?.split(' ')[0]);
}

test('first visit → browse a category → read an article and the next one', async ({ page }) => {
  // Landing
  await page.goto('./#/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your personalized front page for tech content' })).toBeVisible();
  await page.getByRole('link', { name: 'Open your front page' }).click();

  // Dashboard: the seed (5 categories, 19 feeds), day groups, healthy feeds
  const nav = page.getByRole('navigation', { name: 'Feeds' });
  const main = page.getByRole('main');
  await expect(main.getByRole('article').first()).toBeVisible();
  await expect(nav.getByRole('button', { name: / feeds$/ })).toHaveCount(5); // one disclosure per category
  await expect(nav.locator('a[href*="/app/feed/"]')).toHaveCount(19);
  await expect(main.getByRole('heading', { level: 2, name: 'Today' })).toBeVisible();
  await expect(main.getByRole('heading', { level: 2, name: 'Yesterday' })).toBeVisible();
  await expect(nav.getByText('All feeds healthy')).toBeVisible();
  const totalBefore = await toolbarUnread(page);

  // Frontend only shows Frontend sources
  await nav.getByRole('link', { name: /^Frontend, \d+ unread$/ }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Frontend' })).toBeVisible();
  const frontendFeeds = await nav
    .locator('ul[id^="category-feeds-"]')
    .first()
    .locator('a span:not(.visually-hidden):not([aria-hidden])')
    .allTextContents();
  const sources = await main.getByRole('article').locator('p > span:not([aria-hidden])').allTextContents();
  expect(sources.length).toBeGreaterThan(0);
  for (const source of sources) expect(frontendFeeds).toContain(source);
  expect(await toolbarUnread(page)).toBeGreaterThan(0);

  // Back to All Items, open the Cloudflare article (full content → reader)
  await nav.getByRole('link', { name: /^All Items/ }).click();
  await main.getByRole('link', { name: /How we made edge caching twice as fast/ }).click();
  const article = main.getByRole('article', { name: 'How we made edge caching twice as fast' });
  await expect(article.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(article.getByRole('link', { name: 'Cloudflare Blog' })).toBeVisible();
  await expect(article.locator('time')).toHaveAttribute('datetime', '2026-03-10T10:00:00.000Z');
  await expect(article.getByRole('link', { name: /^Open original/ })).toHaveAttribute('target', '_blank');
  const content = page.locator('.readerContent');
  await expect(content.getByRole('heading', { level: 2, name: 'Why latency matters' })).toBeVisible(); // h1 shifted to h2
  await expect(content.locator('script, iframe, [onclick]')).toHaveCount(0);
  await expect(content.locator('img')).toHaveCount(1); // the chart stays, the 1×1 pixel is gone
  expect(await page.evaluate(() => (window as { __pwned?: boolean }).__pwned)).toBeUndefined();

  // Next follows the All Items list
  const next = page.getByRole('navigation', { name: 'Article' }).getByRole('link', { name: /^Next/ });
  const nextTitle = await next.locator('span').last().textContent();
  await next.click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(nextTitle!);

  // Back in the list: both items read, the counts down by 2
  await main.getByRole('link', { name: 'Back to All Items' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'All Items' })).toBeVisible();
  expect(await toolbarUnread(page)).toBe(totalBefore - 2);
  await expect(nav.getByRole('link', { name: new RegExp(`^All Items, ${totalBefore - 2} unread$`) })).toBeVisible();
  for (const title of ['How we made edge caching twice as fast', nextTitle!]) {
    await expect(main.getByRole('article', { name: title })).toHaveAttribute('data-read', 'true');
  }
});
