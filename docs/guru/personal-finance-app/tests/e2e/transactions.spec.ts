import { expect, test } from '@playwright/test';

test('page through, filter with the keyboard and search transactions, then reload', async ({ page }) => {
  await page.goto('./');

  const table = page.getByRole('table', { name: 'Transactions' });
  const rows = table.getByRole('row').filter({ has: page.getByRole('cell') });
  const pagination = page.getByRole('navigation', { name: 'Pagination' });
  const currentPage = pagination.locator('[aria-current="page"]:visible');

  await expect(rows).toHaveCount(10);
  await pagination.getByRole('link', { name: 'Next page' }).click();
  await expect(currentPage).toHaveText('2');
  await expect(page).toHaveURL(/#\/transactions\?page=2$/);

  // Keyboard only: Tab from the search field to the category filter, open it and pick an option
  const category = page.getByRole('combobox', { name: 'Category' });
  await page.getByRole('searchbox', { name: 'Search transaction' }).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(category).toBeFocused();
  await page.keyboard.press('Enter');
  for (let press = 0; press < 4; press++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(category).toHaveText('Dining Out');
  await expect(currentPage).toHaveText('1');
  await expect(page).toHaveURL(/#\/transactions\?category=dining-out$/);
  await expect(rows).toHaveCount(8);

  await page.getByRole('searchbox', { name: 'Search transaction' }).fill('ella');

  // The filters live in the URL, so a reload shows the same list
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('Ella Phillips');
    await expect(rows.last()).toContainText('Ella Phillips');
    await expect(category).toHaveText('Dining Out');
  }
});
