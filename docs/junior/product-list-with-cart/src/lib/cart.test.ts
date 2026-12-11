import { describe, expect, test } from 'vitest'
import type { CartLine } from '../types.ts'
import {
  addToCart,
  changeQuantity,
  countItems,
  formatPrice,
  orderTotal,
  removeFromCart,
} from './cart.ts'
import { productsById } from './products.ts'

// The cart shown in the designs: Tiramisu ×1, Crème Brûlée ×4, Panna Cotta ×2 = 7 items, $46.50.
// The ids are the slugs of the real names, so test 6 also proves slugify() matches the data.
const designCart: CartLine[] = [
  { id: 'classic-tiramisu', quantity: 1 },
  { id: 'vanilla-bean-creme-brulee', quantity: 4 },
  { id: 'vanilla-panna-cotta', quantity: 2 },
]

describe('addToCart', () => {
  test('appends a new item at the end, without mutating the input', () => {
    const lines: CartLine[] = [{ id: 'creme-brulee', quantity: 1 }]
    const result = addToCart(lines, 'tiramisu')
    expect(result).toEqual([
      { id: 'creme-brulee', quantity: 1 },
      { id: 'tiramisu', quantity: 1 },
    ])
    expect(lines).toEqual([{ id: 'creme-brulee', quantity: 1 }])
  })

  test('increments an item already in the cart instead of adding a line', () => {
    expect(addToCart([{ id: 'tiramisu', quantity: 1 }], 'tiramisu')).toEqual([
      { id: 'tiramisu', quantity: 2 },
    ])
  })
})

test('changeQuantity removes the line when the quantity drops to 0', () => {
  const lines: CartLine[] = [
    { id: 'tiramisu', quantity: 1 },
    { id: 'baklava', quantity: 3 },
  ]
  expect(changeQuantity(lines, 'tiramisu', -1)).toEqual([{ id: 'baklava', quantity: 3 }])
})

test('removeFromCart drops one line whatever its quantity and keeps the others in order', () => {
  expect(removeFromCart(designCart, 'vanilla-bean-creme-brulee')).toEqual([
    { id: 'classic-tiramisu', quantity: 1 },
    { id: 'vanilla-panna-cotta', quantity: 2 },
  ])
})

test('countItems sums the quantities', () => {
  expect(countItems(designCart)).toBe(7)
  expect(countItems([])).toBe(0)
})

test('orderTotal matches the design total exactly (cents math)', () => {
  expect(orderTotal(designCart, productsById)).toBe(46.5)
})

test('formatPrice renders US dollars with two decimals', () => {
  expect(formatPrice(46.5)).toBe('$46.50')
  expect(formatPrice(4)).toBe('$4.00')
  expect(formatPrice(0)).toBe('$0.00')
})
