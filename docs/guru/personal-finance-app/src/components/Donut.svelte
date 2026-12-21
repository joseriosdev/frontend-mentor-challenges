<script lang="ts">
  import { donutSegments } from '../lib/budgets';
  import { themeColor } from '../lib/constants';
  import { formatMoney } from '../lib/money';
  import type { Budget, Cents } from '../lib/types';

  let { budgets, spent }: { budgets: readonly Budget[]; spent: Cents } = $props();

  const segments = $derived(donutSegments(budgets));
  const limit = $derived(budgets.reduce((sum, { maximum }) => sum + maximum, 0));
</script>

<!--
  Each segment is a whole circle whose stroke shows one dash. pathLength="1" measures the
  circle as 1, so a budget's share of the total is directly the length of its dash.
-->
<div class="relative mx-auto my-5 size-60 shrink-0">
  <svg viewBox="0 0 240 240" fill="none" aria-hidden="true" class="-rotate-90">
    <circle cx="120" cy="120" r="100.5" stroke-width="39" class="stroke-beige-100" />
    {#each segments as { category, theme, start, length } (category)}
      <circle
        cx="120"
        cy="120"
        r="100.5"
        stroke-width="39"
        pathLength="1"
        stroke={themeColor(theme)}
        stroke-dasharray={`${length} 1`}
        stroke-dashoffset={-start}
      />
    {/each}
    <circle cx="120" cy="120" r="87.5" stroke-width="13" class="stroke-white/25" />
  </svg>
  <p class="type-5 absolute inset-0 flex flex-col items-center justify-center gap-2 text-grey-500">
    <span class="type-1 text-grey-900">{formatMoney(spent, 'short')}</span>
    <span>of {formatMoney(limit, 'short')} limit</span>
  </p>
</div>
