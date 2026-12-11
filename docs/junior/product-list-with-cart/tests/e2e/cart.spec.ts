import { expect, test, type Page } from '@playwright/test'

// Role-based locators: each test also checks the accessible names a screen reader would hear.
const addButton = (page: Page, name: string) =>
  page.getByRole('button', { name: `Add to Cart: ${name}` })
const stepper = (page: Page, name: string) =>
  page.getByRole('group', { name: `Quantity of ${name}` })
const cart = (page: Page) => page.getByRole('complementary')
const cartHeading = (page: Page) => cart(page).getByRole('heading', { level: 2 })

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('add an item and change its quantity, down to 0', async ({ page }) => {
  const waffle = 'Waffle with Berries'

  await addButton(page, waffle).click()
  await expect(stepper(page, waffle)).toContainText('1')
  await expect(cartHeading(page)).toHaveText('Your Cart (1)')
  // Focus moved to the stepper instead of falling back to <body>
  await expect(stepper(page, waffle).getByRole('button', { name: 'Increase quantity' })).toBeFocused()

  const increase = stepper(page, waffle).getByRole('button', { name: 'Increase quantity' })
  await increase.click()
  await increase.click()
  await expect(stepper(page, waffle)).toContainText('3')
  const line = cart(page).getByRole('listitem').filter({ hasText: waffle })
  await expect(line).toContainText('3x')
  await expect(line).toContainText('$19.50')
  await expect(cart(page).getByText('Order Total').locator('..')).toContainText('$19.50')

  const decrease = stepper(page, waffle).getByRole('button', { name: 'Decrease quantity' })
  for (let i = 0; i < 3; i++) await decrease.click()
  await expect(addButton(page, waffle)).toBeVisible()
  await expect(cartHeading(page)).toHaveText('Your Cart (0)')
  await expect(cart(page).getByText('Your added items will appear here')).toBeVisible()
})

test('remove an item from the cart', async ({ page }) => {
  await addButton(page, 'Classic Tiramisu').click()
  await addButton(page, 'Pistachio Baklava').click()

  await cart(page).getByRole('button', { name: 'Remove Classic Tiramisu from cart' }).click()

  await expect(cart(page).getByRole('listitem')).toHaveCount(1)
  await expect(cart(page).getByRole('listitem')).toContainText('Pistachio Baklava')
  await expect(cartHeading(page)).toHaveText('Your Cart (1)')
  await expect(cart(page).getByText('Order Total').locator('..')).toContainText('$4.00')
  await expect(addButton(page, 'Classic Tiramisu')).toBeVisible()
})

test('confirm the order and start a new one', async ({ page }) => {
  // The cart from the designs: Tiramisu ×1, Crème Brûlée ×4, Panna Cotta ×2 = $46.50
  await addButton(page, 'Classic Tiramisu').click()
  await addButton(page, 'Vanilla Bean Crème Brûlée').click()
  const brulee = stepper(page, 'Vanilla Bean Crème Brûlée').getByRole('button', {
    name: 'Increase quantity',
  })
  for (let i = 0; i < 3; i++) await brulee.click()
  await addButton(page, 'Vanilla Panna Cotta').click()
  await stepper(page, 'Vanilla Panna Cotta').getByRole('button', { name: 'Increase quantity' }).click()

  await page.getByRole('button', { name: 'Confirm Order' }).click()

  const dialog = page.getByRole('dialog', { name: 'Order Confirmed' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('listitem')).toHaveCount(3)
  await expect(dialog).toContainText('$46.50')

  await dialog.getByRole('button', { name: 'Start New Order' }).click()

  await expect(dialog).toBeHidden()
  await expect(cartHeading(page)).toHaveText('Your Cart (0)')
  await expect(page.getByRole('button', { name: /^Add to Cart: / })).toHaveCount(9)
  await expect(page.getByRole('heading', { name: 'Desserts', level: 1 })).toBeFocused()
})
