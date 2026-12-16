import { expect, test, type Page } from '@playwright/test';

// The house picks the LAST choice of each board: Rock in the original game, Spock in the bonus game
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
});

// The number inside the header ("Score" and the number share one paragraph)
const score = (page: Page) => page.getByRole('banner').getByText(/^-?\d+$/);
const choiceButtons = (page: Page) => page.getByRole('main').getByRole('button');
// exact: the live region repeats these words ("You win. Score 1."), and "Rules" is inside "Close rules"
const text = (page: Page, value: string) => page.getByText(value, { exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('plays and wins an original round, then plays again keeping the score', async ({ page }) => {
  await page.goto('/');
  await expect(score(page)).toHaveText('0');

  await button(page, 'Paper').click();
  await expect(text(page, 'You picked')).toBeVisible();
  await expect(text(page, 'The house picked')).toBeVisible();
  // Step 2: the house slot is still empty
  await expect(page.getByRole('main').getByRole('img', { name: 'Rock' })).toHaveCount(0);

  // Step 3: the house's chip appears, then step 4: the result
  await expect(page.getByRole('main').getByRole('img', { name: 'Rock' })).toBeVisible();
  await expect(text(page, 'You win')).toBeVisible();
  await expect(score(page)).toHaveText('1');
  await expect(button(page, 'Play again')).toBeFocused();

  await button(page, 'Play again').click();
  await expect(choiceButtons(page)).toHaveCount(3);
  await expect(score(page)).toHaveText('1');
});

test('bonus game keeps its own score and shows its rules', async ({ page }) => {
  await page.goto('/');
  const bonus = page.getByRole('switch', { name: 'Bonus' });

  await bonus.click();
  await expect(bonus).toHaveAttribute('aria-checked', 'true');
  await expect(choiceButtons(page)).toHaveCount(5);
  await expect(page.getByRole('img', { name: 'Rock, Paper, Scissors, Lizard, Spock' })).toBeVisible();

  // Lizard beats Spock
  await button(page, 'Lizard').click();
  await expect(text(page, 'You win')).toBeVisible();
  await expect(score(page)).toHaveText('1');
  await button(page, 'Play again').click();

  const rules = button(page, 'Rules');
  await rules.click();
  const dialog = page.getByRole('dialog', { name: 'Rules' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img', { name: /lizard/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(rules).toBeFocused();

  // Back to the original game: its own score, still 0
  await bonus.click();
  await expect(bonus).toHaveAttribute('aria-checked', 'false');
  await expect(choiceButtons(page)).toHaveCount(3);
  await expect(score(page)).toHaveText('0');
});

test('loses on mobile without horizontal scroll, and a reload resets the score', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  expect(await noHorizontalScroll(page)).toBe(true);

  // Scissors loses to Rock
  await button(page, 'Scissors').click();
  await expect(page.getByRole('switch', { name: 'Bonus' })).toBeDisabled();
  await expect(text(page, 'You lose')).toBeVisible();
  await expect(score(page)).toHaveText('-1');
  // The winner's glow rings pass the viewport edge but must not cause scroll
  expect(await noHorizontalScroll(page)).toBe(true);

  await page.reload();
  await expect(score(page)).toHaveText('0');
});
