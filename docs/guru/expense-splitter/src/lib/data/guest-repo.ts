import { directDebts, memberBalances } from '../domain/balances';
import { isValidExpense, putExpense, removeExpense } from '../domain/expenses';
import { checkPayment } from '../domain/payments';
import { summarize, type GroupSummary } from '../domain/summary';
import { err, ok, type Expense, type Group, type GroupData, type Ledger, type Result, type Settlement } from '../domain/types';
import type { Repo, RepoError } from './repo';

/** The version changes when the stored shape does, so old copies are ignored */
const STORAGE_KEY = 'expense-splitter:guest-groups:v1';

/**
 * sessionStorage: a reload keeps the guest's changes, closing the tab discards them.
 *
 * Storage is outside the app, like a network answer: a tab can still hold data saved by an
 * older version. So the copy is only accepted if the functions that will use it can read it;
 * otherwise it is thrown away and the guest starts again from the sample.
 */
function readStored(): GroupData[] | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!Array.isArray(stored)) return null;
    const groups = stored as GroupData[];
    groups.forEach(summarize); // throws on a shape it can't read
    return groups;
  } catch {
    return null;
  }
}

function store(groups: GroupData[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Blocked or full: the groups stay in memory until the page closes
  }
}

export class GuestRepo implements Repo {
  #groups: GroupData[] | null = null;

  async listGroups(): Promise<Result<GroupSummary[], RepoError>> {
    const groups = await this.#load();
    return groups.ok ? ok(groups.value.map(summarize)) : groups;
  }

  // Copies, as a server would send: a store can never change the repo's data by accident
  async getGroup(groupId: string): Promise<Result<Group, RepoError>> {
    const found = await this.#find(groupId);
    return found.ok ? ok(structuredClone(found.value.group)) : found;
  }

  async getLedger(groupId: string): Promise<Result<Ledger, RepoError>> {
    const found = await this.#find(groupId);
    return found.ok ? ok(structuredClone(found.value.ledger)) : found;
  }

  async saveExpense(groupId: string, expense: Expense): Promise<Result<Expense, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    if (!isValidExpense(expense, found.value.group)) return err('rejected');

    found.value.ledger = putExpense(found.value.ledger, structuredClone(expense));
    this.#save();
    return ok(expense);
  }

  async deleteExpense(groupId: string, expenseId: string): Promise<Result<void, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    if (!found.value.ledger.expenses.some(({ id }) => id === expenseId)) return err('notFound');

    found.value.ledger = removeExpense(found.value.ledger, expenseId);
    this.#save();
    return ok(undefined);
  }

  /** Enforces the same rules as the database will: members of the group, and never more than is owed */
  async addSettlement(groupId: string, settlement: Settlement): Promise<Result<Settlement, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const { group, ledger } = found.value;

    // Already saved: sending the same payment again changes nothing
    if (ledger.settlements.some(({ id }) => id === settlement.id)) return ok(settlement);

    const known = (id: string) => group.members.some((member) => member.id === id);
    if (!known(settlement.from) || !known(settlement.to) || settlement.currency !== group.currency) {
      return err('rejected');
    }
    const balances = memberBalances(group.members, ledger);
    const check = checkPayment(settlement.from, settlement.to, settlement.baseAmount, balances, directDebts(group.members, ledger));
    if (!check.ok) return err('rejected');

    found.value.ledger = { ...ledger, settlements: [...ledger.settlements, structuredClone(settlement)] };
    this.#save();
    return ok(settlement);
  }

  async deleteSettlement(groupId: string, settlementId: string): Promise<Result<void, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const { settlements } = found.value.ledger;
    if (!settlements.some(({ id }) => id === settlementId)) return err('notFound');

    found.value.ledger = { ...found.value.ledger, settlements: settlements.filter(({ id }) => id !== settlementId) };
    this.#save();
    return ok(undefined);
  }

  #save(): void {
    if (this.#groups) store(this.#groups);
  }

  async #find(groupId: string): Promise<Result<GroupData, RepoError>> {
    const groups = await this.#load();
    if (!groups.ok) return groups;
    const found = groups.value.find(({ group }) => group.id === groupId);
    return found ? ok(found) : err('notFound');
  }

  async #load(): Promise<Result<GroupData[], RepoError>> {
    this.#groups ??= readStored();
    if (this.#groups) return ok(this.#groups);
    try {
      // Imported on demand, so only guests download the sample data
      const [{ default: file }, { fromSample }] = await Promise.all([
        import('../../data/sample-groups.json'),
        import('./sample'),
      ]);
      this.#groups = fromSample(file);
    } catch {
      return err('unavailable');
    }
    store(this.#groups);
    return ok(this.#groups);
  }
}
