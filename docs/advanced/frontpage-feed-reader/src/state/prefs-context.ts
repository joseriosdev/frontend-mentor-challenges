import { createContext, type Dispatch } from 'react';
import type { Prefs, PrefsAction } from '@/lib/prefs.ts';

export interface PrefsContextValue {
  prefs: Prefs;
  dispatch: Dispatch<PrefsAction>;
}

export const PrefsContext = createContext<PrefsContextValue | null>(null);
