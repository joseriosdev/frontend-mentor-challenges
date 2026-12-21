import type { GroupSummary } from '../domain/summary';
import type { Result } from '../domain/types';

/** `unavailable`: the data could not be loaded, and trying again may work */
export type RepoError = 'unavailable';

/**
 * Where groups are read and saved. Stores only know this interface, so guest mode and
 * accounts (T4) can swap without touching a component. It grows with the screens that use it.
 */
export interface Repo {
  listGroups(): Promise<Result<GroupSummary[], RepoError>>;
}
