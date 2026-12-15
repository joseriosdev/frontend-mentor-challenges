import { useSyncExternalStore } from 'react';
import { useMediaQuery } from './useMediaQuery.ts';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const forcedTheme = () => document.documentElement.dataset.theme;

/**
 * The theme the page shows right now: the one forced on <html data-theme>
 * (Settings, or the no-flash script before React loads) or else the OS's.
 * A <picture> with prefers-color-scheme sources only knows the OS, so someone
 * who chose Dark on a light system would get the light image.
 */
export function useShownTheme(): 'light' | 'dark' {
  const forced = useSyncExternalStore(subscribe, forcedTheme);
  const osDark = useMediaQuery('(prefers-color-scheme: dark)');
  if (forced === 'light' || forced === 'dark') return forced;
  return osDark ? 'dark' : 'light';
}
