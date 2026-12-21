import { directDebts, memberBalances } from '../domain/balances';
import { isValidExpense, putExpense, removeExpense } from '../domain/expenses';
import { canDeleteGroup, checkCategoryName, checkGroupName, checkMemberName, memberRemoval, removedMembersSettled } from '../domain/groups';
import { checkPayment } from '../domain/payments';
import { summarize, type GroupSummary } from '../domain/summary';
import { CURRENCIES, err, ok, type Currency, type CustomCategory, type Expense, type Group, type GroupData, type Ledger, type Member, type Result, type Settlement } from '../domain/types';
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
    const ledger = putExpense(found.value.ledger, structuredClone(expense));
    if (!removedMembersSettled(found.value.group, ledger)) return err('rejected');

    found.value.ledger = ledger;
    this.#save();
    return ok(expense);
  }

  async deleteExpense(groupId: string, expenseId: string): Promise<Result<void, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    if (!found.value.ledger.expenses.some(({ id }) => id === expenseId)) return err('notFound');
    const ledger = removeExpense(found.value.ledger, expenseId);
    if (!removedMembersSettled(found.value.group, ledger)) return err('rejected');

    found.value.ledger = ledger;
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

  async createGroup(group: Group): Promise<Result<Group, RepoError>> {
    const groups = await this.#load();
    if (!groups.ok) return groups;
    if (groups.value.some((data) => data.group.id === group.id)) return ok(group);
    const valid =
      checkGroupName(group.name).ok &&
      group.members.filter(({ isSelf }) => isSelf).length === 1 &&
      group.members.every((member) => checkMemberName(member.name, group.members, member.id).ok);
    if (!valid) return err('rejected');

    groups.value.push({ group: structuredClone(group), ledger: { expenses: [], settlements: [] } });
    this.#save();
    return ok(group);
  }

  async updateGroup(groupId: string, details: Pick<Group, 'name' | 'description'>): Promise<Result<Group, RepoError>> {
    return this.#changeGroup(groupId, (group) =>
      checkGroupName(details.name).ok ? { ...group, name: details.name.trim(), description: details.description.trim() } : null,
    );
  }

  async changeCurrency(groupId: string, currency: Currency, ledger: Ledger): Promise<Result<void, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const { group } = found.value;
    const changed = { ...group, currency };
    // The same expenses and payments, converted: nothing added, nothing lost, every split adding up
    const sameIds = (a: { id: string }[], b: { id: string }[]) =>
      a.length === b.length && a.every(({ id }) => b.some((other) => other.id === id));
    const valid =
      CURRENCIES.includes(currency) &&
      sameIds(ledger.expenses, found.value.ledger.expenses) &&
      sameIds(ledger.settlements, found.value.ledger.settlements) &&
      ledger.expenses.every((expense) => isValidExpense(expense, changed)) &&
      removedMembersSettled(changed, ledger);
    if (!valid) return err('rejected');

    found.value.group = changed;
    found.value.ledger = structuredClone(ledger);
    this.#save();
    return ok(undefined);
  }

  async deleteGroup(groupId: string): Promise<Result<void, RepoError>> {
    const groups = await this.#load();
    if (!groups.ok) return groups;
    const index = groups.value.findIndex((data) => data.group.id === groupId);
    if (index === -1) return err('notFound');
    const { group, ledger } = groups.value[index];
    if (!canDeleteGroup(memberBalances(group.members, ledger))) return err('rejected');

    groups.value.splice(index, 1);
    this.#save();
    return ok(undefined);
  }

  async saveMember(groupId: string, member: Member): Promise<Result<Member, RepoError>> {
    return this.#changeGroup(groupId, (group) => {
      if (!checkMemberName(member.name, group.members, member.id).ok) return null;
      const existing = group.members.find(({ id }) => id === member.id);
      // Who "you" are can't change from here
      if (existing ? existing.isSelf !== member.isSelf : member.isSelf) return null;
      const members = existing
        ? group.members.map((old) => (old.id === member.id ? structuredClone(member) : old))
        : [...group.members, structuredClone(member)];
      return { ...group, members };
    }).then((result) => (result.ok ? ok(member) : result));
  }

  async removeMember(groupId: string, memberId: string): Promise<Result<'deleted' | 'archived', RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const { group, ledger } = found.value;
    if (!group.members.some(({ id }) => id === memberId)) return err('notFound');
    const removal = memberRemoval(memberId, group, ledger);
    if (!removal.ok) return err('rejected');

    const members =
      removal.value === 'delete'
        ? group.members.filter(({ id }) => id !== memberId)
        : group.members.map((member) => (member.id === memberId ? { ...member, removedAt: new Date().toISOString() } : member));
    found.value.group = { ...group, members };
    this.#save();
    return ok(removal.value === 'delete' ? 'deleted' : 'archived');
  }

  async saveCategory(groupId: string, category: CustomCategory): Promise<Result<CustomCategory, RepoError>> {
    return this.#changeGroup(groupId, (group) => {
      if (!checkCategoryName(category.name, group.categories, category.id).ok) return null;
      const categories = group.categories.some(({ id }) => id === category.id)
        ? group.categories.map((old) => (old.id === category.id ? { ...category } : old))
        : [...group.categories, { ...category }];
      return { ...group, categories };
    }).then((result) => (result.ok ? ok(category) : result));
  }

  async deleteCategory(groupId: string, categoryId: string): Promise<Result<void, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const { group, ledger } = found.value;
    if (!group.categories.some(({ id }) => id === categoryId)) return err('notFound');

    found.value.group = { ...group, categories: group.categories.filter(({ id }) => id !== categoryId) };
    found.value.ledger = {
      ...ledger,
      expenses: ledger.expenses.map((expense) =>
        expense.category.kind === 'custom' && expense.category.id === categoryId
          ? { ...expense, category: { kind: 'preset', name: 'Other' } }
          : expense,
      ),
    };
    this.#save();
    return ok(undefined);
  }

  /** One change to the group itself. `null` from the change means it breaks a rule. */
  async #changeGroup(groupId: string, change: (group: Group) => Group | null): Promise<Result<Group, RepoError>> {
    const found = await this.#find(groupId);
    if (!found.ok) return found;
    const changed = change(found.value.group);
    if (!changed) return err('rejected');
    found.value.group = changed;
    this.#save();
    return ok(structuredClone(changed));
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
