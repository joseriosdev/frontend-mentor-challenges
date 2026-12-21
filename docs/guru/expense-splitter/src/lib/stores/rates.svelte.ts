import { needsRefresh, parseCachedRates, parseRates, type CachedRates, type RatesTable } from '../domain/rates';

const STORAGE_KEY = 'expense-splitter:rates';
const SERVICE_URL = 'https://open.er-api.com/v6/latest/USD';
const TIMEOUT_MS = 8000;

/**
 * - `ready`: today's table.
 * - `stale`: the update failed, so the saved table is used, and the form says from when.
 * - `missing`: no table at all: the form asks for the rate instead. Saving is never blocked.
 */
export type RatesState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; table: RatesTable }
  | { status: 'stale'; table: RatesTable }
  | { status: 'missing' };

function readCache(): CachedRates | null {
  try {
    return parseCachedRates(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

function writeCache(cached: CachedRates): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // Blocked storage: the table still serves this visit
  }
}

async function fetchTable(): Promise<RatesTable | null> {
  try {
    const response = await fetch(SERVICE_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return null;
    const parsed = parseRates(await response.json());
    return parsed.ok ? parsed.value : null;
  } catch {
    // Offline, timed out, blocked or not JSON: all mean "no new table"
    return null;
  }
}

/**
 * Loaded only when a rate is needed (another currency is chosen), so most visits never
 * call the service. One request at a time: every caller waits for the same one.
 */
class RatesStore {
  #state = $state.raw<RatesState>({ status: 'idle' });
  #pending: Promise<void> | null = null;

  get state(): RatesState {
    return this.#state;
  }

  /** The table to convert with, fresh or not */
  get table(): RatesTable | null {
    return this.#state.status === 'ready' || this.#state.status === 'stale' ? this.#state.table : null;
  }

  /** Safe to call often: it does nothing while a table is good or a request is running */
  ensure(): Promise<void> {
    if (this.#state.status === 'ready' || this.#state.status === 'stale') return Promise.resolve();
    this.#pending ??= this.#load().finally(() => (this.#pending = null));
    return this.#pending;
  }

  /** "Try again" after a failure */
  retry(): Promise<void> {
    if (this.#state.status !== 'ready') this.#state = { status: 'idle' };
    return this.ensure();
  }

  async #load(): Promise<void> {
    const cached = readCache();
    if (cached && !needsRefresh(cached, Date.now())) {
      this.#state = { status: 'ready', table: cached.table };
      return;
    }
    this.#state = { status: 'loading' };
    const table = await fetchTable();
    if (table) {
      writeCache({ table, fetchedAt: Date.now() });
      this.#state = { status: 'ready', table };
    } else {
      this.#state = cached ? { status: 'stale', table: cached.table } : { status: 'missing' };
    }
  }
}

export const rates = new RatesStore();
