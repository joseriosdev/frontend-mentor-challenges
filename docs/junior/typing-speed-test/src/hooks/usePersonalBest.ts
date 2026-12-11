import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'typing-speed-test:pb'

/** Reads the stored PB. Returns null when there is none or it is not valid. */
function readPb(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null && 'wpm' in parsed) {
      const { wpm } = parsed
      if (typeof wpm === 'number' && Number.isFinite(wpm) && wpm >= 0) return wpm
    }
    return null
  } catch {
    // Storage disabled (some private modes) or malformed JSON: act as "no PB".
    return null
  }
}

/**
 * Personal best WPM, kept in localStorage.
 * `pb` is null until the first test is finished.
 * `submit(wpm)` raises the PB when wpm beats it (or when there is none yet).
 */
export function usePersonalBest() {
  // Lazy initializer: readPb runs once on mount, not on every render.
  const [pb, setPb] = useState<number | null>(readPb)

  const submit = useCallback((wpm: number) => {
    setPb((prev) => (prev === null || wpm > prev ? wpm : prev))
  }, [])

  // What storage holds right now. Starts as the value just read, so the effect
  // below does not write the same PB back on first load.
  const storedRef = useRef(pb)

  // Writing to storage is a side effect, so it lives in an effect that
  // mirrors the state, not inside the setState updater above.
  useEffect(() => {
    if (pb === null || pb === storedRef.current) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ wpm: pb }))
      storedRef.current = pb
    } catch {
      // Nothing to do: the PB still works for this session.
    }
  }, [pb])

  return { pb, submit }
}
