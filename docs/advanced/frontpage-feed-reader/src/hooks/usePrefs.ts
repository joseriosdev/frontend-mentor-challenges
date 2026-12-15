import { use } from 'react';
import { PrefsContext, type PrefsContextValue } from '@/state/prefs-context.ts';

export function usePrefs(): PrefsContextValue {
  const value = use(PrefsContext);
  if (!value) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return value;
}
