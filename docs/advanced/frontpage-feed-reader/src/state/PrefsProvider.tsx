import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { getPrefs, putPrefs } from '@/lib/db.ts';
import { defaultPrefs, parsePrefs, prefsReducer } from '@/lib/prefs.ts';
import { subscribeToChanges } from '@/lib/sync.ts';
import { PrefsContext } from './prefs-context.ts';

/**
 * Preferences, loaded from IndexedDB and saved back after every user change.
 * The reducer marks where a change came from: only 'user' changes are written,
 * so loading (or another tab's change) never triggers a write loop.
 */
export function PrefsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(prefsReducer, { prefs: defaultPrefs, source: 'storage' });

  useEffect(() => {
    let active = true;
    const load = () =>
      getPrefs<unknown>()
        .then((raw) => {
          if (active) dispatch({ type: 'prefsLoaded', prefs: parsePrefs(raw) });
        })
        .catch(() => {}); // no IndexedDB: the defaults stay
    void load();
    const unsubscribe = subscribeToChanges((stores) => {
      if (stores.includes('prefs')) void load();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (state.source === 'user') void putPrefs(state.prefs).catch(() => {});
  }, [state]);

  const value = useMemo(() => ({ prefs: state.prefs, dispatch }), [state.prefs]);
  return <PrefsContext value={value}>{children}</PrefsContext>;
}
