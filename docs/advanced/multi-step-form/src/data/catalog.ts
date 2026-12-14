import type { AddOn, Plan, Step } from '../types'

// Plain data, no asset imports: the unit tests load this file in Node.
// Icons are mapped to plan ids in the components.

export const PLANS = [
  { id: 'arcade', name: 'Arcade', monthly: 9, yearly: 90 },
  { id: 'advanced', name: 'Advanced', monthly: 12, yearly: 120 },
  { id: 'pro', name: 'Pro', monthly: 15, yearly: 150 },
] as const satisfies readonly Plan[]

export const ADD_ONS = [
  {
    id: 'online-service',
    name: 'Online service',
    description: 'Access to multiplayer games',
    monthly: 1,
    yearly: 10,
  },
  {
    id: 'larger-storage',
    name: 'Larger storage',
    description: 'Extra 1TB of cloud save',
    monthly: 2,
    yearly: 20,
  },
  {
    id: 'customizable-profile',
    name: 'Customizable profile',
    description: 'Custom theme on your profile',
    monthly: 2,
    yearly: 20,
  },
] as const satisfies readonly AddOn[]

export const STEPS = [
  { number: 1, title: 'Your info' },
  { number: 2, title: 'Select plan' },
  { number: 3, title: 'Add-ons' },
  { number: 4, title: 'Summary' },
] as const satisfies readonly Step[]
