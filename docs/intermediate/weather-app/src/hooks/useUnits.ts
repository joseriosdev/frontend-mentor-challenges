import { createContext, useContext } from 'react'
import type { Units } from '@/lib/types'

export type UnitsContextValue = { units: Units; setUnits: (units: Units) => void }

// No JSX here: React Fast Refresh can only hot-swap files that export components alone,
// so the provider component lives in UnitsProvider.tsx.
export const UnitsContext = createContext<UnitsContextValue | null>(null)

export function useUnits(): UnitsContextValue {
  const ctx = useContext(UnitsContext)
  if (!ctx) throw new Error('useUnits() must be used inside <UnitsProvider>')
  return ctx
}
