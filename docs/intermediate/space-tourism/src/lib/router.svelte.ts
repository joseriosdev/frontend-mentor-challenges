import { content } from './content';
import { parseRoute, toHash } from './routes';
import type { Route } from './types';

/**
 * The URL hash is the source of truth for page + tab.
 * - Page links are plain <a href="#/crew">: the browser pushes history and fires hashchange.
 * - Tabs call go(route, { replace: true }): replaceState, so Back leaves the page
 *   instead of stepping through every tab.
 * - Any non-canonical hash (#/crew, #/destination/pluto, '') is rewritten in place.
 */
class Router {
  route = $state<Route>(parseRoute(location.hash, content.tabs));

  constructor() {
    this.#canonicalise();
    window.addEventListener('hashchange', () => {
      this.route = parseRoute(location.hash, content.tabs);
      this.#canonicalise();
    });
  }

  go(route: Route, { replace = false } = {}) {
    if (replace) {
      // replaceState does not fire hashchange, so update the state here
      history.replaceState(history.state, '', toHash(route));
      this.route = route;
    } else {
      location.hash = toHash(route); // fires hashchange → route updated there
    }
  }

  #canonicalise() {
    const hash = toHash(this.route);
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }
}

export const router = new Router();
