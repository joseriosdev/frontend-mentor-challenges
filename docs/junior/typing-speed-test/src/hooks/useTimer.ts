import { useEffect, useRef } from 'react'

// While `running` is true, calls `onTick(Date.now())` every `intervalMs`.
// Stops when `running` turns false or the component unmounts.
//
// No counter here: the reducer computes `elapsedMs = now - startedAt` on each
// TICK, so a late or skipped interval never makes the clock drift.

export function useTimer(running: boolean, onTick: (now: number) => void, intervalMs = 250): void {
  // "Latest ref" pattern: App passes a new onTick function on every render.
  // Keeping it in a ref lets the interval call the newest one without being
  // torn down and recreated on every render.
  const onTickRef = useRef(onTick)
  useEffect(() => {
    onTickRef.current = onTick
  })

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => onTickRef.current(Date.now()), intervalMs)
    // Cleanup runs when running turns false, intervalMs changes, or on unmount.
    return () => clearInterval(id)
  }, [running, intervalMs])
}
