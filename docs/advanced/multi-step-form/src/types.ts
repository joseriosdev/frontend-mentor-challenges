export type PlanId = 'arcade' | 'advanced' | 'pro'
export type AddOnId = 'online-service' | 'larger-storage' | 'customizable-profile'
export type Billing = 'monthly' | 'yearly'
export type StepNumber = 1 | 2 | 3 | 4

/** Anything with a monthly and a yearly price: a plan or an add-on. */
export interface Priced {
  monthly: number
  yearly: number
}

export interface Plan extends Priced {
  id: PlanId
  name: string
}

export interface AddOn extends Priced {
  id: AddOnId
  name: string
  description: string
}

export interface Step {
  number: StepNumber
  title: string
}

export interface PersonalInfo {
  name: string
  email: string
  phone: string
}

/** One message per invalid field; a missing key means "no error". */
export type FormErrors = Partial<Record<keyof PersonalInfo | 'plan', string>>

export interface FormState {
  step: StepNumber
  info: PersonalInfo
  planId: PlanId | null
  billing: Billing
  addOnIds: AddOnId[]
  errors: FormErrors
  confirmed: boolean
}
