import type { Repo } from '../data/repo';
import { directDebts, isSettled, memberBalances, type MemberBalance } from '../domain/balances';
import { simplifyDebts } from '../domain/simplify';
import type { Group, Ledger } from '../domain/types';

type State =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'failed' }
  | { status: 'ready'; group: Group; ledger: Ledger };

const NO_BALANCE: MemberBalance = { memberId: '', paid: 0, share: 0, net: 0 };

/**
 * One group page's data. A new store is made for each group, so nothing from the
 * previous group can show while the next one loads.
 *
 * Balances and debts are never stored: they are derived from the ledger, so any change to
 * it (a payment, an undo) updates every panel at once.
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

  readonly balances = $derived(
    this.#state.status === 'ready' ? memberBalances(this.#state.group.members, this.#state.ledger) : [],
  );
  readonly direct = $derived(
    this.#state.status === 'ready' ? directDebts(this.#state.group.members, this.#state.ledger) : [],
  );
  readonly simplified = $derived(simplifyDebts(this.balances));
  readonly settled = $derived(isSettled(this.balances));

  readonly self = $derived(
    this.#state.status === 'ready' ? this.#state.group.members.find(({ isSelf }) => isSelf) : undefined,
  );
  readonly selfBalance = $derived(
    this.balances.find(({ memberId }) => memberId === this.self?.id) ?? NO_BALANCE,
  );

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
