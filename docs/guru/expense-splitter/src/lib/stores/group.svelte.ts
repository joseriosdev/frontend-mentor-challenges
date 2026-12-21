import type { Repo, RepoError } from '../data/repo';
import { directDebts, isSettled, memberBalances, type MemberBalance } from '../domain/balances';
import { putExpense, removeExpense } from '../domain/expenses';
import { convertLedger } from '../domain/groups';
import { checkPayment, type PaymentError } from '../domain/payments';
import { simplifyDebts } from '../domain/simplify';
import type { UsdRates } from '../domain/rates';
import { err, ok, type Currency, type CustomCategory, type Day, type Expense, type Group, type Ledger, type Member, type Minor, type Result, type Settlement } from '../domain/types';
import { groups } from './groups.svelte';

export interface PaymentInput {
  from: string;
  to: string;
  amount: Minor;
  paidOn: Day;
}

export type SaveError = { kind: 'payment'; error: PaymentError } | { kind: 'repo'; error: RepoError };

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

  /**
   * Optimistic: the payment is in the ledger at once, so every balance updates before the
   * repo answers. If the repo refuses, only this payment is taken out again: anything else
   * that changed meanwhile stays.
   */
  async addPayment(input: PaymentInput): Promise<Result<Settlement, SaveError>> {
    if (this.#state.status !== 'ready') return err({ kind: 'repo', error: 'unavailable' });
    const { group } = this.#state;

    const check = checkPayment(input.from, input.to, input.amount, this.balances, this.direct);
    if (!check.ok) return err({ kind: 'payment', error: check.error });

    // Made here, not in the repo: a retried request carries the same id and can't save twice
    const settlement: Settlement = {
      ...input,
      id: crypto.randomUUID(),
      currency: group.currency,
      rate: 1,
      baseAmount: input.amount,
      createdAt: new Date().toISOString(),
    };
    this.#updateLedger((ledger) => ({ ...ledger, settlements: [...ledger.settlements, settlement] }));

    const saved = await this.#repo.addSettlement(this.#groupId, settlement).catch(() => err('unavailable' as const));
    if (!saved.ok) {
      this.#updateLedger((ledger) => ({ ...ledger, settlements: ledger.settlements.filter(({ id }) => id !== settlement.id) }));
      return err({ kind: 'repo', error: saved.error });
    }
    void groups.load(this.#repo); // the sidebar's balances
    return ok(settlement);
  }

  /**
   * Optimistic, like payments: balances move before the repo answers. A failure puts back
   * only this expense as it was (or removes it, if it was new); other changes stay.
   */
  async saveExpense(expense: Expense): Promise<Result<Expense, SaveError>> {
    if (this.#state.status !== 'ready') return err({ kind: 'repo', error: 'unavailable' });
    const previous = this.#state.ledger.expenses.find(({ id }) => id === expense.id);

    this.#updateLedger((ledger) => putExpense(ledger, expense));
    const saved = await this.#repo.saveExpense(this.#groupId, expense).catch(() => err('unavailable' as const));
    if (!saved.ok) {
      this.#updateLedger((ledger) =>
        previous ? putExpense(ledger, previous) : { ...ledger, expenses: ledger.expenses.filter(({ id }) => id !== expense.id) },
      );
      return err({ kind: 'repo', error: saved.error });
    }
    void groups.load(this.#repo);
    return ok(expense);
  }

  /** Optimistic too. The expense comes back if the repo can't remove it. */
  async deleteExpense(expenseId: string): Promise<Result<Expense, SaveError>> {
    if (this.#state.status !== 'ready') return err({ kind: 'repo', error: 'unavailable' });
    const removed = this.#state.ledger.expenses.find(({ id }) => id === expenseId);
    if (!removed) return err({ kind: 'repo', error: 'notFound' });

    this.#updateLedger((ledger) => removeExpense(ledger, expenseId));
    const result = await this.#repo.deleteExpense(this.#groupId, expenseId).catch(() => err('unavailable' as const));
    if (!result.ok && result.error !== 'notFound') {
      this.#updateLedger((ledger) => putExpense(ledger, removed));
      return err({ kind: 'repo', error: result.error });
    }
    void groups.load(this.#repo);
    return ok(removed);
  }

  /** Undo and delete. The payment comes back if the repo can't remove it. */
  async removePayment(settlementId: string): Promise<Result<void, SaveError>> {
    if (this.#state.status !== 'ready') return err({ kind: 'repo', error: 'unavailable' });
    const removed = this.#state.ledger.settlements.find(({ id }) => id === settlementId);
    if (!removed) return ok(undefined);

    this.#updateLedger((ledger) => ({ ...ledger, settlements: ledger.settlements.filter(({ id }) => id !== settlementId) }));
    const result = await this.#repo.deleteSettlement(this.#groupId, settlementId).catch(() => err('unavailable' as const));
    if (!result.ok && result.error !== 'notFound') {
      this.#updateLedger((ledger) => ({ ...ledger, settlements: [...ledger.settlements, removed] }));
      return err({ kind: 'repo', error: result.error });
    }
    void groups.load(this.#repo);
    return ok(undefined);
  }

  // ---- Settings: rare and deliberate, so they wait for the repo instead of being optimistic --

  updateDetails = (details: Pick<Group, 'name' | 'description'>) =>
    this.#afterRepo(() => this.#repo.updateGroup(this.#groupId, details));

  /** Converts every amount here, with the domain's functions; the repo saves it all at once */
  changeCurrency(currency: Currency, usd: UsdRates): Promise<Result<void, RepoError>> {
    if (this.#state.status !== 'ready') return Promise.resolve(err('unavailable'));
    const ledger = convertLedger(this.#state.group, this.#state.ledger, currency, usd);
    if (!ledger.ok) return Promise.resolve(err('rejected'));
    return this.#afterRepo(() => this.#repo.changeCurrency(this.#groupId, currency, ledger.value));
  }

  saveMember = (member: Member) => this.#afterRepo(() => this.#repo.saveMember(this.#groupId, member));
  removeMember = (memberId: string) => this.#afterRepo(() => this.#repo.removeMember(this.#groupId, memberId));
  saveCategory = (category: CustomCategory) => this.#afterRepo(() => this.#repo.saveCategory(this.#groupId, category));
  deleteCategory = (categoryId: string) => this.#afterRepo(() => this.#repo.deleteCategory(this.#groupId, categoryId));

  async deleteGroup(): Promise<Result<void, RepoError>> {
    const result = await this.#repo.deleteGroup(this.#groupId).catch(() => err('unavailable' as const));
    if (result.ok) void groups.load(this.#repo);
    return result;
  }

  /**
   * Runs a change, then reads the group again from the repo: what is shown is what was
   * saved, including what the repo decided (a member deleted or only marked as removed).
   */
  async #afterRepo<T>(change: () => Promise<Result<T, RepoError>>): Promise<Result<T, RepoError>> {
    const result = await change().catch(() => err('unavailable' as const));
    if (!result.ok) return result;
    const [group, ledger] = await Promise.all([this.#repo.getGroup(this.#groupId), this.#repo.getLedger(this.#groupId)]);
    if (group.ok && ledger.ok) this.#state = { status: 'ready', group: group.value, ledger: ledger.value };
    void groups.load(this.#repo);
    return result;
  }

  #updateLedger(change: (ledger: Ledger) => Ledger): void {
    if (this.#state.status === 'ready') {
      this.#state = { ...this.#state, ledger: change(this.#state.ledger) };
    }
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
