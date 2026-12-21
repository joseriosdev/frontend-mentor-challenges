import type { GroupSummary } from '../domain/summary';
import type { Currency, CustomCategory, Expense, Group, Ledger, Member, Result, Settlement } from '../domain/types';

/**
 * `unavailable`: the data could not be loaded or saved, and trying again may work.
 * `notFound`: no group with that id, or not one this visitor can see.
 * `rejected`: the change breaks a rule, such as paying more than is owed.
 */
export type RepoError = 'unavailable' | 'notFound' | 'rejected';

/**
 * Where groups are read and saved. Stores only know this interface, so guest mode and
 * accounts (T4) can swap without touching a component. It grows with the screens that use it.
 */
export interface Repo {
  listGroups(): Promise<Result<GroupSummary[], RepoError>>;
  /** The group with its members and categories, without expenses */
  getGroup(groupId: string): Promise<Result<Group, RepoError>>;
  /** Every expense and payment of a group: what balances, debts and filters are derived from */
  getLedger(groupId: string): Promise<Result<Ledger, RepoError>>;
  /** Adds the expense, or replaces the one with its id. The id is made by the caller. */
  saveExpense(groupId: string, expense: Expense): Promise<Result<Expense, RepoError>>;
  deleteExpense(groupId: string, expenseId: string): Promise<Result<void, RepoError>>;
  /** The id is made by the caller, so sending the same payment twice can't save it twice */
  addSettlement(groupId: string, settlement: Settlement): Promise<Result<Settlement, RepoError>>;
  deleteSettlement(groupId: string, settlementId: string): Promise<Result<void, RepoError>>;

  /** A new group with its first members. The ids are made by the caller. */
  createGroup(group: Group): Promise<Result<Group, RepoError>>;
  updateGroup(groupId: string, details: Pick<Group, 'name' | 'description'>): Promise<Result<Group, RepoError>>;
  /** The new currency and every amount converted to it, saved together or not at all */
  changeCurrency(groupId: string, currency: Currency, ledger: Ledger): Promise<Result<void, RepoError>>;
  /** Refused while anyone still owes anything */
  deleteGroup(groupId: string): Promise<Result<void, RepoError>>;
  /** Adds the member, or updates the one with its id */
  saveMember(groupId: string, member: Member): Promise<Result<Member, RepoError>>;
  /** Refused at a balance other than 0. With history the member is kept, marked as removed. */
  removeMember(groupId: string, memberId: string): Promise<Result<'deleted' | 'archived', RepoError>>;
  saveCategory(groupId: string, category: CustomCategory): Promise<Result<CustomCategory, RepoError>>;
  /** Its expenses move to Other */
  deleteCategory(groupId: string, categoryId: string): Promise<Result<void, RepoError>>;
}
