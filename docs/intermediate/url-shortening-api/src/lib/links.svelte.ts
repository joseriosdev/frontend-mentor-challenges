import { addLink, parseStoredLinks, STORAGE_KEY } from './links';
import type { ShortLink } from './types';

/**
 * The browser's localStorage, or null when it can't be used. Even reading the
 * `localStorage` property throws a SecurityError when storage is blocked
 * (Safari with cookies off, some sandboxed iframes).
 */
function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The saved links, shared by every component that imports `linkHistory`.
 * The `.svelte.ts` extension lets this module use runes: `items` is reactive state,
 * so any component reading `linkHistory.items` updates when `add()` replaces it.
 * With no usable storage the list still works, it just isn't kept after a reload.
 */
export class LinkHistory {
  items = $state<ShortLink[]>([]);
  #storage: Storage | null;

  constructor(storage: Storage | null) {
    this.#storage = storage;
    try {
      this.items = parseStoredLinks(storage?.getItem(STORAGE_KEY) ?? null);
    } catch {
      // getItem can throw too when storage is blocked: start with an empty list
    }
  }

  add(link: ShortLink): void {
    // Replace the array (addLink is pure) instead of mutating it in place
    this.items = addLink(this.items, link);
    try {
      this.#storage?.setItem(STORAGE_KEY, JSON.stringify(this.items));
    } catch {
      // Storage full or blocked (private mode): keep the in-memory list for this visit
    }
  }
}

export const linkHistory = new LinkHistory(browserStorage());
