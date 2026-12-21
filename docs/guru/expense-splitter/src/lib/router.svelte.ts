import { parseRoute, toHash, type LinkableRoute, type Route } from './routes';

/** The URL is the only source of truth: links change the hash, and the route follows. */
class Router {
  #route = $state.raw<Route>(parseRoute(location.hash));

  constructor() {
    addEventListener('hashchange', () => this.#read());
  }

  get route(): Route {
    return this.#route;
  }

  /** For redirects: the page left behind doesn't stay in the history, so Back works. */
  replace(route: LinkableRoute): void {
    history.replaceState(null, '', toHash(route));
    this.#read(); // replaceState fires no hashchange
  }

  #read(): void {
    this.#route = parseRoute(location.hash);
  }
}

export const router = new Router();
