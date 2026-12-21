import { parseRoute, toHash } from './routes';
import type { ListQuery, Route } from './types';

/**
 * The URL hash is the source of truth for the page and the list filters.
 * - Pages and pagination are plain links: the browser pushes history and fires hashchange.
 * - Filters call filter(): replaceState, so Back doesn't step through every typed letter.
 * - A hash that isn't canonical ('', #/nope, ?page=-1) is corrected in place.
 */
class Router {
  route = $state.raw<Route>(parseRoute(location.hash));

  constructor() {
    this.#correctHash();
    window.addEventListener('hashchange', () => {
      this.route = parseRoute(location.hash);
      this.#correctHash();
    });
  }

  /** Changes the filters of the current list page and goes back to its page 1. */
  filter(changes: Partial<Omit<ListQuery, 'page'>>) {
    if (!('query' in this.route)) return;
    this.route = { ...this.route, query: { ...this.route.query, ...changes, page: 1 } };
    this.#correctHash(); // replaceState doesn't fire hashchange, so the state is set above
  }

  #correctHash() {
    const hash = toHash(this.route);
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }
}

export const router = new Router();
