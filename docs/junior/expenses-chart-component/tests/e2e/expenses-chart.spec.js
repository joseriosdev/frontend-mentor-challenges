import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // A Wednesday at noon, so "today" is the same whenever the tests run
  await page.clock.setFixedTime(new Date(2026, 11, 23, 12));
});

const chart = (page) => page.getByRole('list', { name: 'Spending per day' });
const bar = (page, name) => page.getByRole('button', { name });
const backgroundOf = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('shows a bar per day and highlights only today', async ({ page }) => {
  await page.goto('/');

  const bars = chart(page).getByRole('button');
  await expect(bars).toHaveCount(7);

  const today = bar(page, 'Wednesday, $52.36');
  await expect(today).toHaveAttribute('aria-current', 'date');
  await expect(chart(page).locator('[aria-current]')).toHaveCount(1);
  expect(await backgroundOf(today)).not.toBe(await backgroundOf(bar(page, 'Thursday, $31.07')));
});

test('shows the amount of a day on hover and on keyboard focus', async ({ page }) => {
  await page.goto('/');
  const thursdayAmount = page.getByText('$31.07');
  await expect(thursdayAmount).toBeHidden();

  await bar(page, 'Thursday, $31.07').hover();
  await expect(thursdayAmount).toBeVisible();

  await page.mouse.move(0, 0);
  await expect(thursdayAmount).toBeHidden();

  await page.keyboard.press('Tab');
  await expect(bar(page, 'Monday, $17.45')).toBeFocused();
  await expect(page.getByText('$17.45')).toBeVisible();
});

test('recovers from a failed request with "Try again"', async ({ page }) => {
  await page.route('**/data.json', (route) => route.fulfill({ status: 500 }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toHaveText("We couldn't load your spending.");

  await page.unroute('**/data.json');
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(chart(page).getByRole('button')).toHaveCount(7);
  await expect(page.getByRole('alert')).toBeHidden();
});
