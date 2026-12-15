import { expect, test } from '@playwright/test';

test('navigates between pages, moving focus to the new page and supporting Back', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Space');

  await page.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL(/#\/destination\/moon$/);
  await expect(page.getByRole('heading', { level: 1, name: /pick your destination/i })).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Destination' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page).toHaveTitle('Destination: Moon | Space tourism');

  await page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Crew' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Douglas Hurley' })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/#\/destination\/moon$/);
  await expect(page.getByRole('heading', { level: 1, name: /pick your destination/i })).toBeVisible();
});

test('keeps the selected tab in the URL, with keyboard support and across reloads', async ({ page }) => {
  await page.goto('/#/destination');

  await page.getByRole('tab', { name: 'Titan' }).click();
  await expect(page).toHaveURL(/#\/destination\/titan$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Titan' })).toBeVisible();
  await expect(page.getByRole('tabpanel')).toContainText('1.6 bil. km');

  // Last tab + ArrowRight wraps to the first one; focus follows the selection
  await page.keyboard.press('ArrowRight');
  const moon = page.getByRole('tab', { name: 'Moon' });
  await expect(moon).toBeFocused();
  await expect(moon).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/#\/destination\/moon$/);

  await page.reload();
  await expect(page.getByRole('tab', { name: 'Moon' })).toHaveAttribute('aria-selected', 'true');

  await page.goto('/#/technology/spaceport');
  await expect(page.getByRole('heading', { level: 2, name: 'Spaceport' })).toBeVisible();
  await expect(page.getByRole('tab', { name: '2: Spaceport' })).toHaveAttribute('aria-selected', 'true');
});

test('opens and closes the mobile menu and shows the mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  const openButton = page.getByRole('button', { name: 'Open menu' });
  const menu = page.getByRole('dialog', { name: 'Menu' });

  await openButton.click();
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link')).toHaveCount(4);

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(openButton).toBeFocused();

  await openButton.click();
  await menu.getByRole('link', { name: 'Technology' }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#\/technology\/launch-vehicle$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Launch vehicle' })).toBeVisible();

  // Art direction: below 64rem the landscape crop is the one loaded
  const image = page.getByRole('img', { name: 'Launch vehicle' });
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain('landscape');

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(375);
});
