import { parseRoute, toHash, type LinkableRoute, type Route } from './routes';

/** Marks the history entries this app pushed, so it knows that Back stays inside the app */
const PUSHED = 'expense-splitter:pushed';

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

  /** For something opened over the page, such as a form: Back closes it again. */
  push(route: LinkableRoute): void {
    history.pushState({ [PUSHED]: true }, '', toHash(route));
    this.#read(); // pushState fires no hashchange either
  }

  /**
   * Closes what `push` opened by going back, so the history doesn't fill with copies of the
   * page. A form opened from a pasted link has no entry to go back to: it is replaced instead.
   */
  back(fallback: LinkableRoute): void {
    const state: unknown = history.state;
    if (typeof state === 'object' && state !== null && PUSHED in state) history.back();
    else this.replace(fallback);
  }

  #read(): void {
    this.#route = parseRoute(location.hash);
  }
}

export const router = new Router();
