<script lang="ts">
  import type { DebtView } from '../../lib/domain/suggestions';

  interface Props {
    view: DebtView;
    simplified: number;
    direct: number;
  }
  let { view = $bindable(), simplified, direct }: Props = $props();

  const name = $props.id();
  const options = [
    { value: 'simplified', label: 'Simplified' },
    { value: 'direct', label: 'Direct' },
  ] as const;

  const payments = (n: number) => `${n} ${n === 1 ? 'payment' : 'payments'}`;
</script>

<!-- Native radios: arrow keys, one tab stop and the checked state come from the browser -->
<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
  <fieldset class="flex rounded-md border border-border p-0.5">
    <legend class="sr-only">Show payments</legend>
    {#each options as { value, label } (value)}
      <label
        class="flex min-h-9 cursor-pointer items-center rounded-[0.3rem] px-3 text-sm text-text-secondary transition-colors hover:text-text-primary has-checked:bg-accent-subtle has-checked:font-semibold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-focus forced-colors:has-checked:outline-1"
      >
        <input type="radio" {name} {value} bind:group={view} class="sr-only" />
        {label}
      </label>
    {/each}
  </fieldset>
  <p class="text-sm text-text-secondary">
    {#if view === 'simplified' && simplified > 0 && simplified < direct}
      <strong class="font-semibold text-text-primary">{payments(simplified)}</strong> instead of {direct}
    {:else if view === 'simplified'}
      {payments(simplified)}
    {:else}
      {direct} {direct === 1 ? 'debt' : 'debts'} from the expenses themselves
    {/if}
  </p>
</div>
