import type { Repo } from '../data/repo';
import { overallBalances, type GroupSummary } from '../domain/summary';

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
    // Settled groups go last; the sort is stable, so the rest keep their order
    const groups = result.value.toSorted((a, b) => Number(a.settled) - Number(b.settled));
    this.#state = { status: 'ready', groups };
  }
}

export const groups = new GroupsStore();
