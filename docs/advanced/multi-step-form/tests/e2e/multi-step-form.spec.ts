import { expect, test, type Page } from '@playwright/test'

// Role-based locators: each test also checks the names a screen reader announces.

async function fillPersonalInfo(page: Page) {
  await page.getByLabel('Name').fill('Vanessa Mint')
  await page.getByLabel('Email Address').fill('vanessa@lorem.com')
  await page.getByLabel('Phone Number').fill('+1 234 567 890')
}

const nextStep = (page: Page) => page.getByRole('button', { name: 'Next Step' }).click()
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

/** Personal info → Arcade (monthly) → Online service + Larger storage → summary. */
async function reachSummary(page: Page) {
  await fillPersonalInfo(page)
  await nextStep(page)
  await page.getByRole('radio', { name: /Arcade/ }).check()
  await nextStep(page)
  await page.getByRole('checkbox', { name: /Online service/ }).check()
  await page.getByRole('checkbox', { name: /Larger storage/ }).check()
  await nextStep(page)
  await expect(heading(page, 'Finishing up')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('shows validation messages on the personal info step', async ({ page }) => {
  await nextStep(page)

  await expect(page.getByText('This field is required')).toHaveCount(3)
  const name = page.getByLabel('Name')
  await expect(name).toBeFocused()
  await expect(name).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Name').fill('Vanessa Mint')
  await page.getByLabel('Email Address').fill('vanessamint@')
  await page.getByLabel('Phone Number').fill('+1 234 567 890')
  await nextStep(page)

  await expect(page.getByText('This field is required')).toHaveCount(0)
  await expect(page.getByText('Please enter a valid email')).toBeVisible()
  await expect(heading(page, 'Personal info')).toBeVisible()
})

test('completes the whole sequence with monthly billing', async ({ page }) => {
  await fillPersonalInfo(page)
  await nextStep(page)

  await nextStep(page) // no plan selected yet
  await expect(page.getByRole('alert')).toHaveText('Please select a plan')

  await page.getByRole('radio', { name: /Arcade/ }).check()
  await nextStep(page)
  await page.getByRole('checkbox', { name: /Online service/ }).check()
  await page.getByRole('checkbox', { name: /Larger storage/ }).check()
  await nextStep(page)

  const summary = page.locator('main')
  await expect(summary).toContainText('Arcade (Monthly)')
  await expect(summary).toContainText('$9/mo')
  await expect(summary).toContainText('+$1/mo')
  await expect(summary).toContainText('+$2/mo')
  await expect(summary).toContainText('Total (per month)')
  await expect(summary).toContainText('$12/mo')

  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(heading(page, 'Thank you!')).toBeFocused()
  await expect(page.getByRole('button')).toHaveCount(0)
})

test('goes back to change to yearly billing without losing anything', async ({ page }) => {
  await reachSummary(page)

  await page.getByRole('button', { name: /Change/ }).click()
  await expect(heading(page, 'Select your plan')).toBeVisible()
  await page.getByRole('switch', { name: 'Yearly billing' }).check()
  await expect(page.getByText('$90/yr')).toBeVisible()
  await expect(page.getByText('2 months free')).toHaveCount(3)
  await expect(page.getByRole('radio', { name: /Arcade/ })).toBeChecked()

  await nextStep(page)
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await expect(page.getByText('+$10/yr')).toBeVisible()

  await nextStep(page)
  const summary = page.locator('main')
  await expect(summary).toContainText('Arcade (Yearly)')
  await expect(summary).toContainText('Total (per year)')
  await expect(summary).toContainText('$120/yr')

  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Go Back' }).click()
  await expect(page.getByLabel('Name')).toHaveValue('Vanessa Mint')
})
