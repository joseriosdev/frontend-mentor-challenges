import { GuestRepo } from '../data/guest-repo';
import type { Repo } from '../data/repo';

/** Accounts add `loading` and `signedIn` in T4 */
type Session = { status: 'signedOut' } | { status: 'guest'; repo: Repo };

const GUEST_KEY = 'expense-splitter:guest';

function wasGuest(): boolean {
  try {
    return sessionStorage.getItem(GUEST_KEY) === 'yes';
  } catch {
    return false;
  }
}

class SessionStore {
  #current = $state.raw<Session>(
    wasGuest() ? { status: 'guest', repo: new GuestRepo() } : { status: 'signedOut' },
  );

  get current(): Session {
    return this.#current;
  }

  startGuest(): void {
    if (this.#current.status !== 'signedOut') return;
    try {
      sessionStorage.setItem(GUEST_KEY, 'yes');
    } catch {
      // Guest mode still works, but a reload goes back to the landing page
    }
    this.#current = { status: 'guest', repo: new GuestRepo() };
  }
}

export const session = new SessionStore();
