import { use } from 'react';
import { LibraryContext, type LibraryContextValue } from '@/state/library-context.ts';

export function useLibrary(): LibraryContextValue {
  const value = use(LibraryContext);
  if (!value) throw new Error('useLibrary must be used inside <LibraryProvider>');
  return value;
}
