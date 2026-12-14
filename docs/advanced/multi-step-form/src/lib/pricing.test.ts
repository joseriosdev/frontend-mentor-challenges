import { describe, expect, it } from 'vitest'
import { ADD_ONS, PLANS } from '../data/catalog'
import { calculateTotal, formatPrice } from './pricing'

const [arcade, , pro] = PLANS
const [onlineService, largerStorage] = ADD_ONS

describe('calculateTotal', () => {
  it('adds the monthly plan and add-on prices', () => {
    expect(calculateTotal(arcade, [onlineService, largerStorage], 'monthly')).toBe(12)
  })

  it('uses the yearly prices, with or without add-ons', () => {
    expect(calculateTotal(arcade, [onlineService, largerStorage], 'yearly')).toBe(120)
    expect(calculateTotal(pro, [], 'yearly')).toBe(150)
  })
})

describe('formatPrice', () => {
  it('adds the period suffix and an optional plus sign', () => {
    expect(formatPrice(9, 'monthly')).toBe('$9/mo')
    expect(formatPrice(120, 'yearly')).toBe('$120/yr')
    expect(formatPrice(2, 'monthly', { sign: true })).toBe('+$2/mo')
  })
})
