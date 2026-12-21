<script lang="ts" module>
  /**
   * - `auto`: today's rate from the service.
   * - `custom`: typed by the person ("set by you").
   * - `stored`: the rate saved with an expense being edited, kept until changed.
   */
  export type RateMode = 'auto' | 'custom' | 'stored';
</script>

<script lang="ts">
  import { formatRate } from '../../lib/domain/rates';
  import type { Currency } from '../../lib/domain/types';
  import { rates } from '../../lib/stores/rates.svelte';

  interface Props {
    from: Currency;
    to: Currency;
    /** Already resolved by the form: `custom` when there is no table to read from */
    mode: RateMode;
    text: string;
    /** Today's rate, or null while there is none */
    current: number | null;
    stored?: number;
    /** A date before today: the service only has today's rates */
    past: boolean;
    error?: string | null;
    onedit: () => void;
    onusecurrent: () => void;
    input?: HTMLInputElement;
  }
  let {
    from,
    to,
    mode,
    text = $bindable(),
    current,
    stored,
    past,
    error = null,
    onedit,
    onusecurrent,
    input = $bindable(),
  }: Props = $props();

  const id = $props.id();
  // The service updates at midnight UTC: read in local time, "Dec 20" would show as Dec 19 in America
  const updated = $derived(
    rates.table
      ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(rates.table.updatedAt)
      : null,
  );
  const link = 'min-h-11 shrink-0 rounded-md px-2 text-sm font-semibold text-accent hover:bg-bg-tertiary hover:text-accent-hover';
</script>

<div class="space-y-2 rounded-md border border-border p-3">
  <!-- Polite: loading and outdated rates are announced, but never interrupt typing -->
  <p role="status" class="flex flex-wrap items-center gap-x-1 text-sm">
    {#if rates.state.status === 'loading'}
      <span class="text-text-tertiary">Getting today's exchange rate…</span>
    {:else if rates.state.status === 'stale'}
      <span class="text-warning">Couldn't update exchange rates. Using rates from {updated}.</span>
      <button type="button" class={link} onclick={() => rates.retry()}>Try again</button>
    {:else if rates.state.status === 'missing'}
      <span class="text-warning">Exchange rates couldn't be loaded. Type the rate to use.</span>
      <button type="button" class={link} onclick={() => rates.retry()}>Try again</button>
    {/if}
  </p>

  {#if mode === 'custom'}
    <div>
      <label for="{id}-rate" class="block text-sm font-medium">Exchange rate</label>
      <div class="mt-1 flex items-center gap-2 font-mono text-sm">
        <span aria-hidden="true">1 {from} =</span>
        <input
          bind:this={input}
          bind:value={text}
          id="{id}-rate"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby="{id}-rate-hint{error ? ` ${id}-rate-error` : ''}"
          class="block min-h-11 w-36 rounded-md border border-border bg-bg-primary px-3 text-right text-base tabular-nums aria-invalid:border-error"
        />
        <span aria-hidden="true">{to}</span>
      </div>
      <p id="{id}-rate-hint" class="mt-1 text-sm text-text-tertiary">
        How many {to} one {from} buys. Set by you.
      </p>
      {#if error}
        <p id="{id}-rate-error" class="mt-1 text-sm text-error">{error}</p>
      {/if}
    </div>
    {#if current !== null}
      <button type="button" class={link} onclick={onusecurrent}>Use current rate</button>
    {/if}
  {:else}
    {const rate = $derived(mode === 'stored' ? stored : current)}
    <div class="flex flex-wrap items-center justify-between gap-x-3">
      <p class="text-sm">
        {#if rate === undefined || rate === null}
          <span class="text-text-tertiary">No rate yet.</span>
        {:else}
          <span class="font-mono">{formatRate(rate, from, to)}</span>
          <span class="text-text-tertiary">
            {mode === 'stored' ? '· saved with this expense' : rates.state.status === 'ready' ? `· rates from ${updated}` : ''}
          </span>
        {/if}
      </p>
      <span class="flex">
        {#if mode === 'stored' && current !== null}
          <button type="button" class={link} onclick={onusecurrent}>Use current rate</button>
        {/if}
        <button type="button" class={link} onclick={onedit}>Edit<span class="sr-only"> exchange rate</span></button>
      </span>
    </div>
    {#if error}
      <p class="text-sm text-error">{error}</p>
    {/if}
    {#if past && mode === 'auto'}
      <p class="text-sm text-text-tertiary">Past dates use today's rate. Edit it if you know the rate of that day.</p>
    {/if}
  {/if}
</div>
