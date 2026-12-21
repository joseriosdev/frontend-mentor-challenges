import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

test('move money between a pot and the balance on a phone', async ({ page }) => {
  await page.goto('./#/pots');

  const dialog = page.getByRole('dialog');
  const saved = page.getByRole('progressbar', { name: 'Savings pot saved' });
  const addMoney = page.getByRole('button', { name: 'Add Money to Savings' });
  await expect(saved).toHaveAttribute('aria-valuetext', '$159.00 of $2,000.00');

  // More than the pot holds: the message shows, the field gets the focus and nothing moves
  await page.getByRole('button', { name: 'Withdraw from Savings' }).click();
  const withdrawal = dialog.getByRole('textbox', { name: 'Amount to Withdraw' });
  await withdrawal.fill('500');
  await dialog.getByRole('button', { name: 'Confirm Withdrawal' }).click();
  await expect(withdrawal).toBeFocused();
  await expect(withdrawal).toHaveAccessibleDescription('This pot only holds $159.00.');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // The result is previewed before it is confirmed
  await addMoney.click();
  await dialog.getByRole('textbox', { name: 'Amount to Add' }).fill('400');
  await expect(dialog.getByText('$559.00')).toBeVisible();
  await expect(dialog.getByText('27.95%')).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm Addition' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(addMoney).toBeFocused();

  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(saved).toHaveAttribute('aria-valuetext', '$559.00 of $2,000.00');
    await expect(page.getByText('27.95%')).toBeVisible();
  }

  const expectNoSideScroll = async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  };
  await expectNoSideScroll();

  // The money left the balance: Overview reads the same state as Pots
  await page.getByRole('link', { name: 'Overview' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeFocused();
  const balance = page.getByText('Current Balance').locator('xpath=following-sibling::dd');
  await expect(balance).toHaveText('$4,436.00');
  await expect(page.getByText('Total Saved').locator('xpath=following-sibling::p')).toHaveText('$1,320');
  await expectNoSideScroll();

  // Everything goes back to the start, and stays there
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await dialog.getByRole('button', { name: 'Yes, Reset Everything' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(balance).toHaveText('$4,836.00');
  await page.reload();
  await expect(balance).toHaveText('$4,836.00');
});
