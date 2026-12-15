import { useCallback, useSyncExternalStore } from 'react';

/**
 * True while the media query matches. useSyncExternalStore is React's way to
 * read a value that lives outside React (here the browser's matchMedia) and
 * re-render when it changes, without tearing between components.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

/** The lg breakpoint (64rem): persistent sidebar from here, drawer below. */
export const DESKTOP_QUERY = '(min-width: 64rem)';
