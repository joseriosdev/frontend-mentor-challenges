import { describe, expect, it } from 'vitest'
import { MESSAGES, validatePersonalInfo, validatePlan } from './validation'

describe('validatePersonalInfo', () => {
  it('flags every empty or blank field as required', () => {
    expect(validatePersonalInfo({ name: '', email: '', phone: '   ' })).toEqual({
      name: MESSAGES.required,
      email: MESSAGES.required,
      phone: MESSAGES.required,
    })
  })

  it('flags only a badly formatted email', () => {
    expect(
      validatePersonalInfo({ name: 'Vanessa Mint', email: 'vanessamint@', phone: '+1 234 567 890' }),
    ).toEqual({ email: 'Please enter a valid email' })
  })

  it('accepts valid values with surrounding spaces and rejects a phone with letters', () => {
    const valid = { name: ' Vanessa Mint ', email: ' vanessa@lorem.com ', phone: ' +1 (234) 567-890 ' }
    expect(validatePersonalInfo(valid)).toEqual({})
    expect(validatePersonalInfo({ ...valid, phone: 'call me' })).toEqual({
      phone: 'Please enter a valid phone number',
    })
  })
})

describe('validatePlan', () => {
  it('requires a selection', () => {
    expect(validatePlan(null)).toEqual({ plan: 'Please select a plan' })
    expect(validatePlan('pro')).toEqual({})
  })
})
