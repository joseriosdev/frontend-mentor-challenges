import type { FormErrors, PersonalInfo, PlanId } from '../types'

export const MESSAGES = {
  required: 'This field is required',
  email: 'Please enter a valid email',
  phone: 'Please enter a valid phone number',
  plan: 'Please select a plan',
} as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Optional leading +, then only digits, spaces, dashes and parentheses.
const PHONE_CHARS = /^\+?[\d\s()-]+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, '').length
  return PHONE_CHARS.test(trimmed) && digits >= 7 && digits <= 15
}

/** Returns one message per invalid field, or `{}` when everything is valid. */
export function validatePersonalInfo(info: PersonalInfo): FormErrors {
  const errors: FormErrors = {}

  if (!info.name.trim()) errors.name = MESSAGES.required

  if (!info.email.trim()) errors.email = MESSAGES.required
  else if (!isValidEmail(info.email)) errors.email = MESSAGES.email

  if (!info.phone.trim()) errors.phone = MESSAGES.required
  else if (!isValidPhone(info.phone)) errors.phone = MESSAGES.phone

  return errors
}

export function validatePlan(planId: PlanId | null): FormErrors {
  return planId ? {} : { plan: MESSAGES.plan }
}
