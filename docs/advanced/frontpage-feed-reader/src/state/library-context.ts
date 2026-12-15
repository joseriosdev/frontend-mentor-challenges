import { createContext, type Dispatch } from 'react';
import type { LibraryAction, LibraryState } from '@/lib/library.ts';

export interface LibraryContextValue {
  state: LibraryState;
  dispatch: Dispatch<LibraryAction>;
}

// Separate from LibraryProvider.tsx: a component file should only export
// components, so fast refresh can keep state while you edit it.
export const LibraryContext = createContext<LibraryContextValue | null>(null);
