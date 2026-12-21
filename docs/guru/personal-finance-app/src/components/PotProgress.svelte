<script lang="ts">
  import { formatMoney } from '../lib/money';
  import { formatPercentSaved, percentSaved } from '../lib/pots';
  import type { Cents } from '../lib/types';

  type Props = {
    /** 'Total Saved' on a card, 'New Amount' in a preview. */
    label: string;
    /** Accessible name of the bar. */
    barLabel: string;
    total: Cents;
    target: Cents;
    /** The parts of the bar from left to right: one for a pot, two while previewing a change. */
    bars: readonly { percent: number; color: string }[];
    /** Text color of the percentage. */
    percentColor?: string;
    /** Announces the amount when it changes. */
    live?: boolean;
  };
  let { label, barLabel, total, target, bars, percentColor, live = false }: Props = $props();

  const percent = $derived(percentSaved(total, target));
</script>

<div>
  <div class="mb-4 flex flex-wrap items-center justify-between gap-x-4">
    <span class="text-grey-500">{label}</span>
    <span aria-live={live ? 'polite' : undefined} class="type-1 ml-auto min-w-0 text-right wrap-anywhere">
      {formatMoney(total)}
    </span>
  </div>
  <div
    role="progressbar"
    aria-label={barLabel}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={Math.round(percent)}
    aria-valuetext={`${formatMoney(total)} of ${formatMoney(target)}`}
    class="mb-3.25 flex h-2 gap-0.5 overflow-hidden rounded-sm bg-beige-100 forced-color-adjust-none"
  >
    {#each bars as { percent: width, color }, index (index)}
      {#if width > 0}
        <div
          class="h-full motion-safe:transition-[width] first:rounded-l-sm last:rounded-r-sm"
          style:width={`${width}%`}
          style:background-color={color}
        ></div>
      {/if}
    {/each}
  </div>
  <div class="type-5 flex flex-wrap justify-between gap-x-4 text-grey-500">
    <span class="font-bold" style:color={percentColor}>{formatPercentSaved(total, target)}</span>
    <span class="wrap-anywhere">Target of {formatMoney(target, 'short')}</span>
  </div>
</div>
