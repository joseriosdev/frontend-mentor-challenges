import type { Repo, RepoError } from '../data/repo';
import { overallBalances, type GroupSummary } from '../domain/summary';
import type { Group, Result } from '../domain/types';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; groups: GroupSummary[] };

class GroupsStore {
  #state = $state.raw<State>({ status: 'loading' });

  get state(): State {
    return this.#state;
  }

  overall = $derived(this.#state.status === 'ready' ? overallBalances(this.#state.groups) : []);

  async load(repo: Repo): Promise<void> {
    // Groups already on screen stay there while they refresh
    if (this.#state.status === 'failed') this.#state = { status: 'loading' };

    // Any failure ends in "failed", never in a page that loads forever
    const result = await repo.listGroups().catch(() => null);
    if (!result?.ok) {
      this.#state = { status: 'failed' };
      return;
    }
    // Kept in the repo's order: the sidebar must not reshuffle when a group becomes settled
    this.#state = { status: 'ready', groups: result.value };
  }

  /** The sidebar and overview list it as soon as it exists */
  async create(repo: Repo, group: Group): Promise<Result<Group, RepoError>> {
    const result = await repo.createGroup(group).catch(() => ({ ok: false as const, error: 'unavailable' as const }));
    if (result.ok) await this.load(repo);
    return result;
  }
}

export const groups = new GroupsStore();
