import { addLink, parseStoredLinks, STORAGE_KEY } from './links';
import type { ShortLink } from './types';

/**
 * The saved links, shared by every component that imports `linkHistory`.
 * The `.svelte.ts` extension lets this module use runes: `items` is reactive state,
 * so any component reading `linkHistory.items` updates when `add()` replaces it.
 */
export class LinkHistory {
  items = $state<ShortLink[]>([]);
  #storage: Storage;

  constructor(storage: Storage) {
    this.#storage = storage;
    this.items = parseStoredLinks(storage.getItem(STORAGE_KEY));
  }

  add(link: ShortLink): void {
    // Replace the array (addLink is pure) instead of mutating it in place
    this.items = addLink(this.items, link);
    try {
      this.#storage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    } catch {
      // Storage full or blocked (private mode): keep the in-memory list for this visit
    }
  }
}

export const linkHistory = new LinkHistory(localStorage);
