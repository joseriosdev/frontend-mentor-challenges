<script lang="ts">
  import { themeColor } from '../lib/constants';
  import { formatDate } from '../lib/dates';
  import { formatMoney, formatSigned } from '../lib/money';
  import { DEFAULT_QUERY, toHash } from '../lib/routes';
  import type { Budget, Cents, Transaction } from '../lib/types';
  import ActionMenu from './ActionMenu.svelte';
  import Avatar from './Avatar.svelte';
  import Card from './Card.svelte';
  import Icon from './Icon.svelte';

  type Props = {
    budget: Budget;
    spent: Cents;
    latest: readonly Transaction[];
    onedit: () => void;
    ondelete: () => void;
  };
  let { budget, spent, latest, onedit, ondelete }: Props = $props();

  const { category, maximum } = $derived(budget);
  const color = $derived(themeColor(budget.theme));
  // An overspent budget shows a full bar and nothing remaining
  const percent = $derived(Math.min(100, (spent / maximum) * 100));
  const remaining = $derived(Math.max(0, maximum - spent));

  const seeAll = $derived(toHash({ page: 'transactions', query: { ...DEFAULT_QUERY, category } }));
</script>

{#snippet figure(label: string, amount: Cents, barColor: string)}
  <!-- The color bar is a pseudo-element: a div in a dl may only hold dt and dd -->
  <div
    class="relative flex min-w-0 flex-col gap-1 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-sm before:bg-(--bar)"
    style:--bar={barColor}
  >
    <dt class="type-5 text-grey-500">{label}</dt>
    <dd class="font-bold wrap-anywhere">{formatMoney(amount)}</dd>
  </div>
{/snippet}

<Card class="flex flex-col gap-5">
  <div class="flex items-center gap-4">
    <span class="size-4 shrink-0 rounded-full" style:background-color={color}></span>
    <h2 class="type-2">{category}</h2>
    <!-- Negative margins: the button's 44px touch area doesn't move the design's icon -->
    <div class="-my-3 -mr-3.75 ml-auto">
      <ActionMenu
        label={`Options for ${category}`}
        items={[
          { label: 'Edit Budget', onselect: onedit },
          { label: 'Delete Budget', onselect: ondelete, destructive: true },
        ]}
      />
    </div>
  </div>

  <div class="flex flex-col gap-4">
    <p class="text-grey-500">Maximum of {formatMoney(maximum)}</p>
    <div
      role="progressbar"
      aria-label={`${category} budget spent`}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${formatMoney(spent)} of ${formatMoney(maximum)}`}
      class="h-8 rounded-sm bg-beige-100 p-1"
    >
      <div
        class="h-full rounded-sm motion-safe:transition-[width]"
        style:width={`${percent}%`}
        style:background-color={color}
      ></div>
    </div>
    <dl class="grid grid-cols-2 gap-4">
      {@render figure('Spent', spent, color)}
      {@render figure('Remaining', remaining, 'var(--color-beige-100)')}
    </dl>
  </div>

  <section class="rounded-xl bg-beige-100 p-4 md:p-5">
    <div class="mb-2 flex items-center justify-between gap-4">
      <h3 class="type-3">Latest Spending</h3>
      <a
        href={seeAll}
        class="flex items-center gap-3 text-grey-500 hover:text-grey-900 motion-safe:transition-colors"
      >
        <span>See All <span class="sr-only">{category} transactions</span></span>
        <Icon name="caret-right" />
      </a>
    </div>
    <ul>
      {#each latest as { id, avatar, name, amount, date } (id)}
        <li class="type-5 flex items-center gap-4 border-grey-500/15 py-3 not-last:border-b last:pb-0">
          <Avatar src={avatar} small class="max-md:hidden" />
          <span class="min-w-0 flex-1 truncate font-bold">{name}</span>
          <span class="flex flex-col gap-1 text-right">
            <span class={['font-bold', amount > 0 && 'text-green']}>{formatSigned(amount)}</span>
            <span class="text-grey-500">{formatDate(date)}</span>
          </span>
        </li>
      {/each}
    </ul>
  </section>
</Card>
