import type { CartLine, Product } from '../types.ts'

/*
 * Pure cart rules: no Solid, no DOM. Every function returns a NEW array and leaves its
 * input untouched, so the store can hand the result to reconcile() and the tests can run in Node.
 * Lines keep insertion order: the cart lists items in the order they were first added.
 */

/** Adds one unit: a new line at the end, or +1 on the existing line. */
export function addToCart(lines: readonly CartLine[], id: string): CartLine[] {
  if (lines.some((line) => line.id === id)) return changeQuantity(lines, id, 1)
  return [...lines, { id, quantity: 1 }]
}

/** Adds `delta` to a line; a quantity of 0 or less removes it. Unknown ids change nothing. */
export function changeQuantity(lines: readonly CartLine[], id: string, delta: number): CartLine[] {
  return lines
    .map((line) => (line.id === id ? { ...line, quantity: line.quantity + delta } : line))
    .filter((line) => line.quantity > 0)
}

/** Drops a line whatever its quantity. */
export function removeFromCart(lines: readonly CartLine[], id: string): CartLine[] {
  return lines.filter((line) => line.id !== id)
}

/** Total number of units, the "(7)" in "Your Cart (7)". */
export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}

/**
 * Sum of price × quantity. Added up in whole cents and divided once at the end:
 * adding floats directly drifts (0.1 + 0.2 !== 0.3).
 */
export function orderTotal(
  lines: readonly CartLine[],
  productsById: ReadonlyMap<string, Pick<Product, 'price'>>,
): number {
  const cents = lines.reduce((sum, line) => {
    const price = productsById.get(line.id)?.price ?? 0
    return sum + Math.round(price * 100) * line.quantity
  }, 0)
  return cents / 100
}

// Created once: building an Intl formatter is relatively expensive.
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** 46.5 → "$46.50" */
export function formatPrice(amount: number): string {
  return usd.format(amount)
}
