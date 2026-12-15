import { useEffect, useLayoutEffect, useMemo, useReducer, type ReactNode } from 'react';
import { APPEARANCE_STORAGE_KEY, appearanceOf, applyAppearance, type Appearance } from '@/lib/appearance.ts';
import { getPrefs, putPrefs } from '@/lib/db.ts';
import { defaultPrefs, parsePrefs, prefsReducer } from '@/lib/prefs.ts';
import { subscribeToChanges } from '@/lib/sync.ts';
import { PrefsContext } from './prefs-context.ts';

/** Atkinson Hyperlegible is a reader option: its CSS (and so its files) downloads only once chosen. */
let hyperlegibleLoaded = false;
function loadHyperlegible() {
  if (hyperlegibleLoaded) return;
  hyperlegibleLoaded = true;
  void import('@fontsource/atkinson-hyperlegible/400.css');
  void import('@fontsource/atkinson-hyperlegible/700.css');
}

/**
 * Preferences, loaded from IndexedDB and saved back after every user change.
 * The reducer marks where a change came from: only 'user' changes are written,
 * so loading (or another tab's change) never triggers a write loop.
 *
 * It also owns the appearance: theme, contrast and motion attributes and the
 * reader's custom properties on <html>, plus their localStorage mirror for
 * the no-flash script in index.html.
 */
export function PrefsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(prefsReducer, { prefs: defaultPrefs, source: 'storage', loaded: false });

  useEffect(() => {
    let active = true;
    const load = () =>
      getPrefs<unknown>()
        .then((raw) => {
          if (active) dispatch({ type: 'prefsLoaded', prefs: parsePrefs(raw) });
        })
        .catch(() => {}); // no IndexedDB: the defaults stay (and whatever the mirror set)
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

  // A string, so the effect reruns only when the appearance itself changes,
  // not on every unrelated pref (sort, recent searches…)
  const appearance = JSON.stringify(appearanceOf(state.prefs));
  const readerFont = state.prefs.readerFont;

  // Layout effect: the new theme is on <html> before the browser paints, so a
  // click on "Dark" never shows one light frame. Skipped until IndexedDB
  // answered: the defaults would undo what the no-flash script applied.
  useLayoutEffect(() => {
    if (!state.loaded) return;
    applyAppearance(document.documentElement, JSON.parse(appearance) as Appearance);
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, appearance);
    } catch {
      // storage blocked: the theme still applies, it just may flash on reload
    }
  }, [state.loaded, appearance]);

  useEffect(() => {
    if (readerFont === 'hyperlegible') loadHyperlegible();
  }, [readerFont]);

  const value = useMemo(() => ({ prefs: state.prefs, dispatch }), [state.prefs]);
  return <PrefsContext value={value}>{children}</PrefsContext>;
}
