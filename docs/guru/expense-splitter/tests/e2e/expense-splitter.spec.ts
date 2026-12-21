import { expect, test } from '@playwright/test';
import { mockNetwork } from './mocks.ts';

test('try as a guest and log an expense', async ({ page }) => {
  const network = await mockNetwork(page);

  await page.goto('/');
  await page.getByRole('link', { name: 'Try as guest' }).first().click();
  await page.getByRole('link', { name: /^Trip to Japan/ }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Trip to Japan' })).toBeFocused();

  const balance = (sentence: string) => page.getByText(`${sentence} in Trip to Japan`, { exact: true });
  await expect(balance('You are owed 216 dollars and 46 cents')).toBeAttached();

  // The equal split is the fast path: the share for each of the 4 members shows while typing
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add an expense' });
  await dialog.getByRole('textbox', { name: 'Amount', exact: true }).fill('60');
  await expect(dialog.getByText('$15.00 each')).toBeVisible();
  await dialog.getByRole('textbox', { name: /^Description/ }).fill('Ramen');
  await dialog.getByRole('button', { name: 'Save expense' }).click();
  await expect(dialog).toBeHidden();

  // Newest first, and you paid for the other three: 216.46 + 45.00
  const firstRow = page.getByRole('region', { name: 'Expenses and payments' }).getByRole('listitem').first();
  await expect(firstRow).toContainText('Ramen');
  await expect(balance('You are owed 261 dollars and 46 cents')).toBeAttached();

  // Saved for real, not only on screen
  await page.reload();
  await expect(balance('You are owed 261 dollars and 46 cents')).toBeAttached();
  await expect(firstRow).toContainText('Ramen');

  network.assertNoStrayRequests();
});

test('settle a debt: record it, undo it, then pay part of it', async ({ page }) => {
  const network = await mockNetwork(page);

  await page.goto('/#/guest');
  await page.getByRole('link', { name: /^Trip to Japan/ }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Trip to Japan' })).toBeFocused();

  // The balance card is checked through the sentence a screen reader hears
  const balance = (sentence: string) => page.getByText(`${sentence} in Trip to Japan`, { exact: true });
  const sidebarJapan = page.getByRole('navigation', { name: 'Groups' }).getByRole('link', { name: /^Trip to Japan/ });
  await expect(balance('You are owed 216 dollars and 46 cents')).toBeAttached();

  // One tap records the full amount: every balance follows, and focus lands on Undo
  await page.getByRole('button', { name: 'Record: Jordan Park paid you $216.46' }).click();
  await expect(balance("You're settled up")).toBeAttached();
  await expect(sidebarJapan).toContainText('$0.00');
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeFocused();

  // Undo puts the debt back, and focus returns to the suggestions
  await undo.click();
  await expect(balance('You are owed 216 dollars and 46 cents')).toBeAttached();
  await expect(sidebarJapan).toContainText('+$216.46');
  await expect(page.getByRole('heading', { name: 'Suggested payments' })).toBeFocused();

  // Other amount: too much is refused with the maximum, then part of it is recorded
  await page.getByRole('button', { name: /^Other amount: Jordan Park paid you/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Record a payment' });
  const amount = dialog.getByRole('textbox', { name: 'Amount' });
  await expect(amount).toHaveValue('216.46');

  await amount.fill('500');
  await dialog.getByRole('button', { name: 'Record payment' }).click();
  await expect(amount).toHaveAccessibleDescription(/The most you can record is \$216\.46\./);
  await expect(amount).toBeFocused();

  await amount.fill('100');
  await expect(dialog.getByText('Left after this: $116.46')).toBeVisible();
  await dialog.getByRole('button', { name: 'Record payment' }).click();
  await expect(dialog).toBeHidden();
  await expect(balance('You are owed 116 dollars and 46 cents')).toBeAttached();

  // The payment is in the timeline, dated by the fixed clock
  await expect(page.getByRole('button', { name: /Jordan Park paid Alex Chen.*today/ })).toBeVisible();

  network.assertNoStrayRequests();
});
