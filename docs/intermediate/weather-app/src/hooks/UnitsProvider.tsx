import { useMemo, useState, type ReactNode } from 'react'
import type { Units } from '@/lib/types'
import { DEFAULT_UNITS } from '@/lib/units'
import { UnitsContext } from './useUnits'

/** Shares the units with every card, without passing them through props. */
export function UnitsProvider({ children }: { children: ReactNode }) {
  const [units, setUnits] = useState<Units>(DEFAULT_UNITS)
  // Memoised, so consumers re-render only when the units change, not on every provider render.
  const value = useMemo(() => ({ units, setUnits }), [units])
  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>
}
