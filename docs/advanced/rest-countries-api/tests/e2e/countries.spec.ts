import { expect, test } from '@playwright/test';

// Flags come from a CDN: answer with a tiny SVG so the tests never depend on the network.
test.beforeEach(async ({ page }) => {
  await page.route('https://flagcdn.com/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"/>' }),
  );
});

test.use({ colorScheme: 'light' });

// 1
test('search and region filter live in the URL and survive a reload', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('main article');
  const names = page.locator('main article h2');
  await expect(cards).toHaveCount(250);

  const search = page.getByLabel('Search for a country');
  // Fast typing: each key starts a router navigation, and one that finishes late must not
  // overwrite the field. It is a race, so type quickly (2 ms per key) three times.
  for (let round = 0; round < 3; round++) {
    await search.fill('');
    await search.pressSequentially('united kingdom', { delay: 2 });
    await expect(search).toHaveValue('united kingdom');
  }
  await search.fill('bel');
  await expect(names.filter({ hasText: /^Belgium$/ })).toHaveCount(1);
  await expect(names.filter({ hasText: /^Belize$/ })).toHaveCount(1);
  for (const name of await names.allTextContents()) expect(name.toLowerCase()).toContain('bel');
  await expect(page).toHaveURL(/q=bel/);

  // Keyboard only: open with ArrowDown (active = "All regions"), 4 down to Europe, Enter
  const button = page.locator('#region-button');
  await page.getByRole('button', { name: 'Filter by Region' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(button).toHaveText('Europe');
  await expect(button).toBeFocused();
  await expect(names.filter({ hasText: /^Belize$/ })).toHaveCount(0);
  await expect(names.filter({ hasText: /^Belgium$/ })).toHaveCount(1);
  await expect(page).toHaveURL(/region=europe/);
  const filtered = await names.allTextContents();

  await page.reload();
  await expect(search).toHaveValue('bel');
  await expect(button).toHaveText('Europe');
  await expect(names).toHaveText(filtered);

  await search.fill('zzz');
  await expect(page.getByText('No countries match "zzz"')).toBeVisible();
});

// 2
test('detail page, border countries and Back keep the list', async ({ page }) => {
  await page.goto('/#/?q=belgium');
  await page.getByRole('link', { name: 'Belgium', exact: true }).click();

  const heading = page.getByRole('heading', { level: 1 });
  await expect(page).toHaveURL(/#\/country\/BEL$/);
  await expect(heading).toHaveText('Belgium');
  await expect(heading).toBeFocused();
  await expect(page).toHaveTitle('Belgium | REST Countries');
  await expect(page.getByRole('main')).toContainText('België');
  await expect(page.getByRole('main')).toContainText('Dutch, French, German');
  const borders = page.getByRole('region', { name: 'Border Countries:' }).getByRole('link');
  await expect(borders).toHaveText(['France', 'Germany', 'Luxembourg', 'Netherlands']);

  await borders.filter({ hasText: 'Germany' }).click();
  await expect(heading).toHaveText('Germany');
  await expect(heading).toBeFocused();

  const back = page.getByRole('button', { name: 'Back' });
  await back.click();
  await expect(heading).toHaveText('Belgium');
  await back.click();
  await expect(page.getByLabel('Search for a country')).toHaveValue('belgium');
  await expect(page).toHaveURL(/q=belgium/);

  await page.goto('/#/country/XYZ');
  await expect(page.getByText('We couldn\'t find a country with the code "XYZ".')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to all countries' })).toBeVisible();
});

// 3
test('theme toggle persists and the mobile layout has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.locator('main article').first()).toBeVisible();

  const html = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Dark Mode' });
  const noHorizontalScroll = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const bodyBackground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  // The dark page color as the browser resolves it (no hard-coded rgb: HSL→RGB rounding varies)
  const darkPage = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--color-blue-950)';
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });

  await expect(html).not.toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const lightPage = await bodyBackground();
  await noHorizontalScroll();

  await toggle.click();
  await expect(html).toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  // poll: the background has a short color transition
  await expect.poll(bodyBackground).toBe(darkPage);
  expect(darkPage).not.toBe(lightPage);
  await noHorizontalScroll();

  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  await toggle.click();
  await expect(html).not.toHaveClass(/dark/);
  await expect.poll(bodyBackground).toBe(lightPage);
  await noHorizontalScroll();
});
