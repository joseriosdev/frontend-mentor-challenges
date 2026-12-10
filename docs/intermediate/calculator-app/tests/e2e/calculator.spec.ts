import { expect, test } from '@playwright/test';

test('performs operations with x and / before + and -', async ({ page }) => {
  await page.goto('/');

  for (const name of ['1', '2', 'plus', '3', 'multiply', '4', 'equals']) {
    await page.getByRole('button', { name, exact: true }).click();
  }

  await expect(page.locator('output')).toHaveText('24');
});

test.describe('with a light system color scheme', () => {
  test.use({ colorScheme: 'light' });

  test('starts on theme 2 and keeps the chosen theme after a reload', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', '2');

    // Users click the visible number; it belongs to the label of the hidden radio
    await page.getByRole('group', { name: 'Color theme' }).getByText('3', { exact: true }).click();
    await expect(html).toHaveAttribute('data-theme', '3');

    await page.reload();
    await expect(html).toHaveAttribute('data-theme', '3');
    await expect(page.getByRole('radio', { name: '3' })).toBeChecked();
  });
});

test('works with the physical keyboard', async ({ page }) => {
  await page.goto('/');
  const output = page.locator('output');

  await page.keyboard.type('9*9');
  await page.keyboard.press('Enter');
  await expect(output).toHaveText('81');

  await page.keyboard.press('Backspace');
  await expect(output).toHaveText('8');

  await page.keyboard.press('Escape');
  await expect(output).toHaveText('0');
});
