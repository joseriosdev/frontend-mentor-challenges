import { expect, test, type Page } from '@playwright/test';
import { DEAD_URL, mockFeedProxy, NEW_FEED_URL, NOW } from './mock-proxy.ts';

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

test('manage feeds: add (errors, then success), edit and remove a feed', async ({ page }) => {
  await page.goto('./#/app');
  const nav = page.getByRole('navigation', { name: 'Feeds' });
  const main = page.getByRole('main');
  await expect(main.getByRole('article').first()).toBeVisible();
  await nav.getByRole('link', { name: 'Manage feeds' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Manage feeds' })).toBeFocused();

  const url = main.getByLabel('Feed URL');
  const add = main.getByRole('button', { name: 'Add feed' });

  // Errors: specific, linked to the field (its accessible description), the
  // typed text kept, focus back in the field
  await url.fill('not a url');
  await add.click();
  await expect(url).toHaveAccessibleDescription(/This doesn't look like a web address/);
  await expect(url).toHaveAttribute('aria-invalid', 'true');
  await expect(url).toBeFocused();

  await url.fill(DEAD_URL);
  await add.click();
  await expect(url).toHaveAccessibleDescription(/We couldn't find a feed at this address \(404\)/);
  await expect(url).toHaveValue(DEAD_URL);

  await url.fill('https://css-tricks.com/feed/');
  await add.click();
  await expect(url).toHaveAccessibleDescription(/You already follow CSS-Tricks/);

  // Success, into Design: the preview shows what was found, the sidebar has it
  await url.fill(NEW_FEED_URL);
  await main.getByRole('combobox', { name: 'Category' }).selectOption({ label: 'Design' });
  await add.click();
  const preview = main.getByRole('region', { name: 'Example Weekly' });
  await expect(preview).toContainText('Notes on building for the web, every week.');
  await expect(preview).toContainText('2 items · Design');
  await expect(preview.locator('span[aria-hidden="true"]').first()).toHaveText('E'); // letter tile (no icon)
  await expect(url).toHaveValue('');
  await expect(url).not.toHaveAttribute('aria-invalid');
  const design = nav.getByRole('listitem').filter({ has: page.getByRole('link', { name: /^Design, / }) });
  await expect(design.getByRole('link', { name: 'Example Weekly, 2 unread' })).toBeVisible();

  // Its articles are in its own list
  await design.getByRole('link', { name: 'Example Weekly, 2 unread' }).click();
  await expect(main.getByRole('article', { name: 'Designing calm interfaces' })).toBeVisible();
  await nav.getByRole('link', { name: 'Manage feeds' }).click();

  // Edit the title inline: the sidebar follows, focus returns to Edit
  await main.getByRole('button', { name: /^Edit Example Weekly$/ }).click();
  await main.getByLabel('Title').fill('Example');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(design.getByRole('link', { name: 'Example, 2 unread' })).toBeVisible();
  await expect(main.getByRole('button', { name: /^Edit Example$/ })).toBeFocused();

  // Remove after confirming: gone from the sidebar, its articles gone
  await main.getByRole('button', { name: /^Remove Example$/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Remove Example?' });
  await expect(dialog).toContainText('Its 2 items and read history will be deleted');
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Remove feed' }).click();
  await expect(dialog).toBeHidden();
  await expect(nav.getByRole('link', { name: /^Example/ })).toHaveCount(0);
  await expect(main.getByRole('heading', { level: 4, name: 'Example' })).toHaveCount(0);
  await nav.getByRole('link', { name: /^All Items/ }).click();
  await expect(main.getByRole('article').first()).toBeVisible();
  await expect(main.getByRole('article', { name: /Designing calm interfaces|Forms that forgive/ })).toHaveCount(0);
});

test('search, bookmark, layout and settings persist', async ({ page }) => {
  await page.goto('./#/app');
  const nav = page.getByRole('navigation', { name: 'Feeds' });
  const main = page.getByRole('main');
  await expect(main.getByRole('article').first()).toBeVisible();

  // In All Items, choose the Cards layout
  const layout = main.getByRole('group', { name: 'Layout' });
  await layout.getByTitle('Cards').click();
  await expect(layout.getByRole('radio', { name: 'Cards' })).toBeChecked();

  // Type "container" in the search box and press Enter
  const search = page.getByRole('searchbox', { name: 'Search articles' });
  await search.fill('container');
  await search.press('Enter');
  await expect(main.getByRole('heading', { level: 1, name: 'Search' })).toBeFocused();
  await expect(main.getByRole('status')).toHaveText(/^\d+ results? for "container"$/);

  // Refine on the search page, key by key: the URL follows the field, and no
  // keystroke is lost while it does (fill() would set it in one go)
  await search.press('End');
  await search.pressSequentially(' queries');
  await expect(search).toHaveValue('container queries');
  await expect(page).toHaveURL(/q=container(%20|\+)queries/);
  await expect(main.getByRole('status')).toHaveText(/^\d+ results? for "container queries"$/);
  const first = main.getByRole('article').first();
  await expect(first).toHaveAccessibleName(/Container queries in practice/);
  await expect(first.locator('h3 mark')).toHaveText(['Container', 'queries']);

  // Save the first result: the nav count and Saved follow
  await first.getByRole('button', { name: 'Save' }).click();
  await expect(first.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'true');
  await expect(nav.getByRole('link', { name: 'Saved, 1 article' })).toBeVisible();
  await nav.getByRole('link', { name: /^Saved/ }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Saved' })).toBeFocused();
  await expect(main.getByRole('article')).toHaveCount(1);
  await expect(main.getByRole('article')).toHaveAccessibleName(/Container queries in practice/);

  // Open Settings and choose Dark theme and text size L: each applies at once
  // and is announced. Segments are clicked by their label, like a user does
  await page.getByRole('banner').getByRole('link', { name: 'Settings' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused();
  const html = page.locator('html');
  const announcer = page.locator('[role=status][aria-live=polite]').first();
  const theme = main.getByRole('group', { name: 'Theme' });
  await theme.locator('label', { has: page.getByRole('radio', { name: 'Dark' }) }).click();
  await expect(theme.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(announcer).toHaveText('Dark theme on');
  const size = main.getByRole('group', { name: 'Text size' });
  await size.locator('label', { has: page.getByRole('radio', { name: 'L (large)' }) }).click();
  await expect(announcer).toHaveText('Text size large');
  await expect(html).toHaveCSS('--reader-size', '1.25rem');

  // Reload: theme and text size come back (the no-flash script, then the
  // prefs), Saved still has the item, and lists still render as a card grid
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveCSS('--reader-size', '1.25rem');
  await expect(main.getByRole('group', { name: 'Text size' }).getByRole('radio', { name: 'L (large)' })).toBeChecked();
  await nav.getByRole('link', { name: /^Saved/ }).click();
  await expect(main.getByRole('article')).toHaveCount(1);
  await expect(nav.getByRole('link', { name: 'Saved, 1 article' })).toBeVisible();
  await nav.getByRole('link', { name: /^All Items/ }).click();
  await expect(main.getByRole('group', { name: 'Layout' }).getByRole('radio', { name: 'Cards' })).toBeChecked();
  const grid = main.getByRole('list').first();
  await expect(grid).toHaveCSS('display', 'grid');
  await expect(grid.getByRole('article').first()).toBeVisible();
});
