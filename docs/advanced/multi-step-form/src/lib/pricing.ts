import type { AddOn, Billing, Plan, Priced } from '../types'

const SUFFIX: Record<Billing, string> = { monthly: 'mo', yearly: 'yr' }

/** The price of a plan or add-on for the chosen billing period. */
export function priceFor(item: Priced, billing: Billing): number {
  return item[billing]
}

/** Plan price plus every selected add-on, all in the same billing period. */
export function calculateTotal(plan: Plan, addOns: readonly AddOn[], billing: Billing): number {
  return addOns.reduce((sum, addOn) => sum + priceFor(addOn, billing), priceFor(plan, billing))
}

/** `formatPrice(9, 'monthly')` → `"$9/mo"`; with `{ sign: true }` → `"+$9/mo"` (add-ons). */
export function formatPrice(
  amount: number,
  billing: Billing,
  options: { sign?: boolean } = {},
): string {
  return `${options.sign ? '+' : ''}$${amount}/${SUFFIX[billing]}`
}
