import { createContext, type Dispatch } from 'react';
import type { LibraryAction, LibraryState } from '@/lib/library.ts';

/** Changes that are saved: the state updates at once, then IndexedDB follows. */
export interface LibraryActions {
  markRead: (ids: string[]) => void;
  markUnread: (ids: string[]) => void;
}

export interface LibraryContextValue {
  state: LibraryState;
  /** Raw dispatch, for state that isn't saved by the provider (fetch progress) */
  dispatch: Dispatch<LibraryAction>;
  actions: LibraryActions;
}

// Separate from LibraryProvider.tsx: a component file should only export
// components, so fast refresh can keep state while you edit it.
export const LibraryContext = createContext<LibraryContextValue | null>(null);
