<script lang="ts">
  import potIcon from '../assets/icons/icon-pot.svg';
  import Avatar from '../components/Avatar.svelte';
  import Donut from '../components/Donut.svelte';
  import LegendItem from '../components/LegendItem.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import SectionLink from '../components/SectionLink.svelte';
  import { buildBills, summariseBills } from '../lib/bills';
  import { spentByCategory } from '../lib/budgets';
  import { themeColor } from '../lib/constants';
  import { formatDate } from '../lib/dates';
  import { finance } from '../lib/finance.svelte';
  import { formatMoney, formatSigned } from '../lib/money';
  import { DEFAULT_QUERY, routeTo, toHash } from '../lib/routes';
  import { TODAY, expenses, income, transactions } from '../lib/seed';
  import { queryTransactions } from '../lib/transactions';
  import type { PageId } from '../lib/types';

  /** How many pots and budgets are listed. The totals always count all of them. */
  const LISTED = 4;

  const month = TODAY.slice(0, 7);

  // Transactions never change, so these are worked out once
  const latest = queryTransactions(transactions, DEFAULT_QUERY).slice(0, 5);
  const { paid, upcoming, dueSoon } = summariseBills(buildBills(transactions, TODAY));
  const bills = [
    { label: 'Paid Bills', amount: paid.amount, color: themeColor('green') },
    { label: 'Total Upcoming', amount: upcoming.amount, color: themeColor('yellow') },
    { label: 'Due Soon', amount: dueSoon.amount, color: themeColor('cyan') },
  ];

  // These follow what the user changes on the other pages
  const { balance, budgets, pots } = $derived(finance.state);
  const totalSaved = $derived(pots.reduce((sum, { total }) => sum + total, 0));
  const totalSpent = $derived(
    budgets.reduce((sum, { category }) => sum + spentByCategory(transactions, category, month), 0),
  );

  const figures = $derived([
    { label: 'Current Balance', amount: balance, dark: true },
    { label: 'Income', amount: income, dark: false },
    { label: 'Expenses', amount: expenses, dark: false },
  ]);
</script>

{#snippet header(title: string, page: PageId, link = 'See Details')}
  <div class="flex items-center justify-between gap-4">
    <h2 class="type-2">{title}</h2>
    <SectionLink href={toHash(routeTo(page))} text={link} name={`${link}: ${title}`} />
  </div>
{/snippet}

<PageHeader title="Overview" />

<dl class="mb-8 grid gap-3 md:grid-cols-3 md:gap-6">
  {#each figures as { label, amount, dark } (label)}
    <div class={['@container rounded-xl p-5 md:p-6', dark ? 'bg-grey-900 text-white' : 'bg-white']}>
      <dt class={dark ? '' : 'text-grey-500'}>{label}</dt>
      <!-- Beside the open sidebar the cards are narrower than the amount, so it shrinks to fit -->
      <dd class="type-1 mt-3 text-[length:min(2rem,19cqi)]! wrap-anywhere">{formatMoney(amount)}</dd>
    </div>
  {/each}
</dl>

<!--
  The sidebar can be open or minimized, so the window's width doesn't say how much room a card
  has. The Pots and Budgets cards look at their own width instead (@container).
-->
<div class="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
  <div class="flex min-w-0 flex-col gap-4 md:gap-6">
    <section class="rounded-xl bg-white p-5 md:p-8">
      {@render header('Pots', 'pots')}
      <div class="@container mt-5">
        <div class="grid items-center gap-5 @lg:grid-cols-[minmax(15.4375rem,max-content)_minmax(0,1fr)]">
          <div class="flex items-center gap-4 rounded-xl bg-beige-100 px-4 py-5">
            <span class="flex size-10 shrink-0 items-center justify-center">
              <img src={potIcon} alt="" width="28" height="36" />
            </span>
            <div class="min-w-0">
              <h3 class="type-4 text-grey-500">Total Saved</h3>
              <p class="type-1 mt-2.75 wrap-anywhere">{formatMoney(totalSaved, 'short')}</p>
            </div>
          </div>
          {#if pots.length > 0}
            <!-- Filled by column, as in the design. The order in the page stays the user's order. -->
            <dl class="grid auto-cols-[minmax(0,1fr)] grid-flow-col grid-rows-[repeat(2,auto)] gap-4">
              {#each pots.slice(0, LISTED) as { id, name, total, theme } (id)}
                <LegendItem label={name} amount={formatMoney(total, 'short')} color={themeColor(theme)} />
              {/each}
            </dl>
          {:else}
            <p class="text-grey-500">No pots yet.</p>
          {/if}
        </div>
      </div>
    </section>

    <section class="flex-1 rounded-xl bg-white p-5 md:p-8">
      {@render header('Transactions', 'transactions', 'View All')}
      <ul class="mt-8">
        {#each latest as { id, avatar, name, amount, date } (id)}
          <li class="flex items-center gap-4 border-grey-100 py-5 not-last:border-b first:pt-0 last:pb-0">
            <Avatar src={avatar} />
            <span class="min-w-0 flex-1 truncate font-bold">{name}</span>
            <span class="flex flex-col gap-2 text-right">
              <span class={['font-bold', amount > 0 && 'text-green']}>{formatSigned(amount)}</span>
              <span class="type-5 text-grey-500">{formatDate(date)}</span>
            </span>
          </li>
        {/each}
      </ul>
    </section>
  </div>

  <div class="flex min-w-0 flex-col gap-4 md:gap-6">
    <!-- Takes the room that is left, so both columns end at the same height -->
    <section class="flex flex-1 flex-col rounded-xl bg-white p-5 md:p-8">
      {@render header('Budgets', 'budgets')}
      <div class="@container mt-5 flex flex-1 flex-col justify-center md:min-h-75.5">
        <div class="grid items-center gap-4 @min-[22.5rem]:grid-cols-[minmax(0,1fr)_auto]">
          <Donut {budgets} spent={totalSpent} />
          {#if budgets.length > 0}
            <dl class="grid grid-cols-2 gap-4 @min-[22.5rem]:grid-cols-1">
              {#each budgets.slice(0, LISTED) as { category, maximum, theme } (category)}
                <LegendItem label={category} amount={formatMoney(maximum)} color={themeColor(theme)} />
              {/each}
            </dl>
          {:else}
            <p class="text-center text-grey-500">No budgets yet.</p>
          {/if}
        </div>
      </div>
    </section>

    <section class="rounded-xl bg-white p-5 md:p-8">
      {@render header('Recurring Bills', 'recurring-bills')}
      <dl class="mt-8 grid gap-3">
        {#each bills as { label, amount, color } (label)}
          <div
            class="flex justify-between gap-4 rounded-lg border-l-4 bg-beige-100 py-5 pr-4 pl-3"
            style:border-color={color}
          >
            <dt class="text-grey-500">{label}</dt>
            <dd class="font-bold">{formatMoney(amount)}</dd>
          </div>
        {/each}
      </dl>
    </section>
  </div>
</div>
