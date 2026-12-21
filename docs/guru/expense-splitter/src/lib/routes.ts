export type Route =
  | { page: 'landing' }
  /** Starts guest mode, then goes to the groups: the link to share */
  | { page: 'guest' }
  | { page: 'groups' }
  | { page: 'notFound' };

export function parseRoute(hash: string): Route {
  // "#/app/" and "#/app" are the same page
  const path = hash.replace(/^#/, '').replace(/\/+$/, '');
  switch (path) {
    case '':
      return { page: 'landing' };
    case '/guest':
      return { page: 'guest' };
    case '/app':
      return { page: 'groups' };
    default:
      return { page: 'notFound' };
  }
}

export type LinkableRoute = Exclude<Route, { page: 'notFound' }>;

export function toHash(route: LinkableRoute): string {
  switch (route.page) {
    case 'landing':
      return '#/';
    case 'guest':
      return '#/guest';
    case 'groups':
      return '#/app';
  }
}
