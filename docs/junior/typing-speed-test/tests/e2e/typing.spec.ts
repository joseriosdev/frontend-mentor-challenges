// Browser tests (Playwright, Chromium) on the built app. Run with `npm run test:e2e`.
// Each test gets a fresh browser context, so localStorage starts empty (no PB yet).
import { expect, test, type Page } from '@playwright/test'

/** Switches to Passage mode (no time limit) and returns the passage text. */
async function preparePassageTest(page: Page): Promise<string> {
  await page.goto('/')
  // The radio itself is visually hidden: click its pill (the <label>), like a user does.
  await page.locator('label').filter({ hasText: /^Passage$/ }).click()
  await expect(page.getByRole('radio', { name: 'Passage' })).toBeChecked()
  // The full text sits in a visually hidden <p> linked to the input by aria-describedby.
  const input = page.getByRole('textbox', { name: 'Type the passage here' })
  const textId = await input.getAttribute('aria-describedby')
  return (await page.locator(`[id="${textId}"]`).textContent()) ?? ''
}

/** The value next to a label on the results cards, e.g. card(page, 'Accuracy:'). */
function card(page: Page, label: string) {
  return page.getByRole('region').locator('div', { has: page.getByText(label, { exact: true }) }).locator('dd')
}

test('a perfect run sets the baseline, and the personal best survives a reload', async ({ page }) => {
  const text = await preparePassageTest(page)

  await page.getByRole('button', { name: 'Start Typing Test' }).click()
  await page.keyboard.type(text)

  await expect(page.getByRole('heading', { name: 'Baseline Established!' })).toBeFocused()
  await expect(card(page, 'Accuracy:')).toHaveText('100%')
  const wpm = (await card(page, 'WPM:').textContent()) ?? ''
  expect(Number(wpm)).toBeGreaterThan(0)

  await page.reload()
  await expect(page.getByRole('banner')).toContainText(`${wpm} WPM`)
})

test('an error fixed with Backspace still counts against accuracy', async ({ page }) => {
  const text = await preparePassageTest(page)
  const wrong = text[0] === 'x' ? 'y' : 'x'

  // Start without the button: click the blurred passage where the hint is. The hint
  // has pointer-events: none (the click lands on the passage below), so Playwright's
  // "does this element receive the click" check is skipped with force.
  await page.getByText('Or click the text and start typing').click({ force: true })
  await page.keyboard.type(wrong)
  await page.keyboard.press('Backspace')
  await page.keyboard.type(text)

  await expect(page.getByRole('heading', { name: 'Baseline Established!' })).toBeVisible()
  // Not checked on Accuracy: 1 error in 200+ keystrokes is 99.6%, which rounds to 100%.
  // The Characters card shows the error count itself, so that is the reliable check.
  await expect(card(page, 'Characters')).toContainText(`${text.length} correct`)
  await expect(card(page, 'Characters')).toContainText('1 incorrect')
})
