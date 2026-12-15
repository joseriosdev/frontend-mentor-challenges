import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { Units } from '@/lib/types'
import { parseStoredUnits } from '@/lib/units'
import { UnitsContext } from './useUnits'

const STORAGE_KEY = 'weather:units'

// localStorage can throw (blocked storage, private mode, quota): the app must work without it.
function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStored(units: Units) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(units))
  } catch {
    // not saved; the choice still applies for this visit
  }
}

/** Shares the units with every card, without passing them through props, and remembers the choice. */
export function UnitsProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: storage is read once, on the first render, not on every render.
  const [units, setUnitsState] = useState(() => parseStoredUnits(readStored()))

  // Saving inside the setter (an event), not in an effect: no write on mount, nothing to sync.
  const setUnits = useCallback((next: Units) => {
    setUnitsState(next)
    writeStored(next)
  }, [])

  // Memoised, so consumers re-render only when the units change, not on every provider render.
  const value = useMemo(() => ({ units, setUnits }), [units, setUnits])
  return <UnitsContext.Provider value={value}>{children}</UnitsContext.Provider>
}
