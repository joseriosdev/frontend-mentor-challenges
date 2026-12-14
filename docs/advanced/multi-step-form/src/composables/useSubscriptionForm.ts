import { computed, inject, reactive, readonly, ref, watch, type InjectionKey } from 'vue'
import { ADD_ONS, PLANS } from '../data/catalog'
import { calculateTotal } from '../lib/pricing'
import { validatePersonalInfo, validatePlan } from '../lib/validation'
import type {
  AddOn,
  AddOnId,
  FormErrors,
  FormState,
  PersonalInfo,
  Plan,
  PlanId,
  StepNumber,
} from '../types'

const INFO_FIELDS: (keyof PersonalInfo)[] = ['name', 'email', 'phone']

/**
 * All the form's state and the only functions allowed to change it.
 * Called once in App.vue and shared with `provide`; components read it with `useSubscriptionForm()`.
 */
export function createSubscriptionForm() {
  const state = reactive<FormState>({
    step: 1,
    info: { name: '', email: '', phone: '' },
    planId: null,
    billing: 'monthly',
    addOnIds: [],
    errors: {},
    confirmed: false,
  })

  // False until the user moves for the first time, so the page doesn't grab focus on load.
  const navigated = ref(false)

  // Derived state: computed from `state`, never stored.
  const plan = computed<Plan | null>(() => PLANS.find((p) => p.id === state.planId) ?? null)
  const selectedAddOns = computed<AddOn[]>(() =>
    ADD_ONS.filter((addOn) => state.addOnIds.includes(addOn.id)),
  )
  const total = computed(() =>
    plan.value ? calculateTotal(plan.value, selectedAddOns.value, state.billing) : 0,
  )

  // Errors appear only after "Next Step". From then on, re-check as the user types,
  // but only the fields that already show an error: fixing one clears it at once,
  // and a field the user hasn't reached yet never gets a new message.
  watch(
    () => [state.info.name, state.info.email, state.info.phone],
    () => {
      const fresh = validatePersonalInfo(state.info)
      for (const field of INFO_FIELDS) {
        if (!state.errors[field]) continue
        if (fresh[field]) state.errors[field] = fresh[field]
        else delete state.errors[field]
      }
    },
  )

  function validateCurrentStep(): FormErrors {
    switch (state.step) {
      case 1:
        return validatePersonalInfo(state.info)
      case 2:
        return validatePlan(state.planId)
      default:
        return {} // add-ons are optional, the summary has nothing to check
    }
  }

  function goTo(step: StepNumber) {
    state.step = step
    state.errors = {}
    navigated.value = true
  }

  /** Validates the current step; moves forward (or confirms on step 4) only when it is valid. */
  function next(): boolean {
    state.errors = validateCurrentStep()
    if (Object.keys(state.errors).length > 0) return false

    if (state.step === 4) confirm()
    else goTo((state.step + 1) as StepNumber)
    return true
  }

  function back() {
    if (state.step > 1) goTo((state.step - 1) as StepNumber)
  }

  /** Jump back to an earlier step ("Change" on the summary). Never forward: that would skip validation. */
  function goBackTo(step: StepNumber) {
    if (step < state.step) goTo(step)
  }

  function selectPlan(id: PlanId) {
    state.planId = id
    delete state.errors.plan
  }

  function toggleAddOn(id: AddOnId) {
    state.addOnIds = state.addOnIds.includes(id)
      ? state.addOnIds.filter((selected) => selected !== id)
      : [...state.addOnIds, id]
  }

  function confirm() {
    state.confirmed = true
    navigated.value = true
  }

  return {
    state,
    navigated: readonly(navigated),
    plan,
    selectedAddOns,
    total,
    next,
    back,
    goBackTo,
    selectPlan,
    toggleAddOn,
  }
}

export type SubscriptionForm = ReturnType<typeof createSubscriptionForm>

/** Typed key: `inject` knows exactly what it gets back. */
export const SUBSCRIPTION_FORM_KEY: InjectionKey<SubscriptionForm> = Symbol('subscription-form')

export function useSubscriptionForm(): SubscriptionForm {
  const form = inject(SUBSCRIPTION_FORM_KEY)
  if (!form) throw new Error('useSubscriptionForm() needs createSubscriptionForm() provided by an ancestor')
  return form
}
