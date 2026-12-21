import { expect, test } from '@playwright/test';

test('create a budget, keep it after a reload, see its transactions, edit and delete it', async ({ page }) => {
  await page.goto('./#/budgets');

  const dialog = page.getByRole('dialog');
  const maximum = dialog.getByRole('textbox', { name: 'Maximum Spend' });
  const groceries = page.getByRole('heading', { level: 2, name: 'Groceries' });
  const progress = page.getByRole('progressbar', { name: 'Groceries budget spent' });
  const options = page.getByRole('button', { name: 'Options for Groceries' });

  // An empty form shows the error and moves the focus to the field
  await page.getByRole('button', { name: 'Add New Budget' }).click();
  await dialog.getByRole('button', { name: 'Add Budget' }).click();
  await expect(maximum).toBeFocused();
  await expect(maximum).toHaveAccessibleDescription('Enter an amount greater than 0, for example 50 or 49.99.');

  // Used categories can't be chosen, so the first free one is already selected
  await expect(dialog.getByRole('combobox', { name: 'Budget Category' })).toHaveText('Groceries');
  await maximum.fill('1,000,000,000');
  await expect(maximum).toHaveAccessibleDescription('Enter an amount of $999,999,999.99 or less.');
  await maximum.fill('200');
  await maximum.press('Enter');
  await expect(dialog).toHaveCount(0);

  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(groceries).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuetext', '$78.50 of $200.00');
  }

  await page.getByRole('link', { name: 'See All Groceries transactions' }).click();
  await expect(page).toHaveURL(/#\/transactions\?category=groceries$/);
  await expect(page.getByRole('combobox', { name: 'Category' })).toHaveText('Groceries');
  await page.goBack();

  await options.click();
  await page.getByRole('menuitem', { name: 'Edit Budget' }).click();
  await expect(maximum).toHaveValue('200');
  await maximum.fill('1,250.5');
  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(progress).toHaveAttribute('aria-valuetext', '$78.50 of $1,250.50');
  await expect(options).toBeFocused();

  await options.click();
  await page.getByRole('menuitem', { name: 'Delete Budget' }).click();
  await dialog.getByRole('button', { name: 'Yes, Confirm Deletion' }).click();
  await expect(groceries).toHaveCount(0);
  // The button that opened the dialog is gone with its card
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
