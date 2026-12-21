import { summarize, type GroupSummary } from '../domain/summary';
import { err, ok, type GroupData, type Result } from '../domain/types';
import type { Repo, RepoError } from './repo';

/** The version changes when the stored shape does, so old copies are ignored */
const STORAGE_KEY = 'expense-splitter:guest-groups:v1';

/** sessionStorage: a reload keeps the guest's changes, closing the tab discards them */
function readStored(): GroupData[] | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    return Array.isArray(stored) ? (stored as GroupData[]) : null;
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
