import type { GroupSummary } from '../domain/summary';
import type { Group, Ledger, Result } from '../domain/types';

/**
 * `unavailable`: the data could not be loaded, and trying again may work.
 * `notFound`: no group with that id, or not one this visitor can see.
 */
export type RepoError = 'unavailable' | 'notFound';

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
}
