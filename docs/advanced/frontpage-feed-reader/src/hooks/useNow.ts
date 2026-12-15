import { useEffect, useState } from 'react';

/**
 * The current time, refreshed every `intervalMs`. Components read "now" from
 * here instead of calling Date.now() while rendering, so rendering stays pure
 * and relative times ("5m ago") still move forward.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
