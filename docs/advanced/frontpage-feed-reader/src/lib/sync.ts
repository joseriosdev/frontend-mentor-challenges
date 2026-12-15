// Cross-tab sync. IndexedDB is shared by every tab of the site, but React state
// is per tab: after a write, we tell the other tabs which stores changed so
// they reload them. BroadcastChannel never delivers a message to its sender.

export type StoreName = 'feeds' | 'categories' | 'items' | 'readItems' | 'bookmarks' | 'prefs';

interface ChangeMessage {
  type: 'changed';
  stores: StoreName[];
}

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('frontpage');

export function postChange(stores: StoreName[]): void {
  channel?.postMessage({ type: 'changed', stores } satisfies ChangeMessage);
}

/** Calls `onChange` when another tab changed data; returns the unsubscribe function. */
export function subscribeToChanges(onChange: (stores: StoreName[]) => void): () => void {
  if (!channel) return () => {};
  const listener = (event: MessageEvent<ChangeMessage>) => {
    if (event.data?.type === 'changed') onChange(event.data.stores);
  };
  channel.addEventListener('message', listener);
  return () => channel.removeEventListener('message', listener);
}
