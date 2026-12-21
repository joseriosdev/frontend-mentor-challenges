import type { Repo } from '../data/repo';
import type { Group, Ledger } from '../domain/types';

type State =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'failed' }
  | { status: 'ready'; group: Group; ledger: Ledger };

/**
 * One group page's data. A new store is made for each group, so nothing from the
 * previous group can show while the next one loads.
 */
export class GroupStore {
  #state = $state.raw<State>({ status: 'loading' });
  readonly #repo: Repo;
  readonly #groupId: string;

  constructor(repo: Repo, groupId: string) {
    this.#repo = repo;
    this.#groupId = groupId;
  }

  get state(): State {
    return this.#state;
  }

  /** Only writes the state, never reads it: safe to call from an effect */
  async load(): Promise<void> {
    this.#state = { status: 'loading' };
    const [group, ledger] = await Promise.all([
      this.#repo.getGroup(this.#groupId),
      this.#repo.getLedger(this.#groupId),
    ]).catch(() => [null, null]);

    if (group?.ok && ledger?.ok) {
      this.#state = { status: 'ready', group: group.value, ledger: ledger.value };
    } else {
      const notFound = (group && !group.ok && group.error === 'notFound') || false;
      this.#state = { status: notFound ? 'notFound' : 'failed' };
    }
  }
}
