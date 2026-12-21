<script lang="ts">
  import recurringBillsIcon from '../assets/icons/icon-recurring-bills.svg';
  import BillTable from '../components/BillTable.svelte';
  import Card from '../components/Card.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import SearchField from '../components/SearchField.svelte';
  import Select from '../components/Select.svelte';
  import { buildBills, queryBills, summariseBills } from '../lib/bills';
  import { SORTS } from '../lib/constants';
  import { formatMoney } from '../lib/money';
  import { router } from '../lib/router.svelte';
  import { TODAY, transactions } from '../lib/seed';
  import type { ListQuery } from '../lib/types';

  const sortOptions = SORTS.map(({ id, label }) => ({ value: id, label }));

  let { query }: { query: ListQuery } = $props();

  // Transactions never change, so neither do the bills. Only the list depends on the URL.
  const bills = buildBills(transactions, TODAY);
  const { total, paid, upcoming, dueSoon } = summariseBills(bills);
  const summary = [
    { label: 'Paid Bills', ...paid, urgent: false },
    { label: 'Total Upcoming', ...upcoming, urgent: false },
    { label: 'Due Soon', ...dueSoon, urgent: true },
  ];

  const results = $derived(queryBills(bills, query));
</script>

<PageHeader title="Recurring Bills" />

<div class="grid gap-6 xl:grid-cols-[21.0625rem_minmax(0,1fr)] xl:items-start">
  <div class="grid gap-3 md:grid-cols-2 md:gap-6 xl:grid-cols-1">
    <section class="flex items-center gap-5 rounded-xl bg-grey-900 p-5 text-white md:flex-col md:items-start md:gap-8 md:p-8">
      <img src={recurringBillsIcon} alt="" width="32" height="28" />
      <div>
        <h2 class="type-4">Total Bills</h2>
        <p class="type-1 mt-2.5">{formatMoney(total.amount)}</p>
      </div>
    </section>

    <Card>
      <h2 class="type-3">Summary</h2>
      <dl class="type-5 mt-5">
        {#each summary as { label, count, amount, urgent } (label)}
          <div
            class={[
              'flex justify-between gap-4 border-grey-100 py-4 not-last:border-b first:pt-0 last:pb-0',
              urgent && 'text-red',
            ]}
          >
            <dt class={urgent ? '' : 'text-grey-500'}>{label}</dt>
            <dd class="font-bold">{count} ({formatMoney(amount)})</dd>
          </div>
        {/each}
      </dl>
    </Card>
  </div>

  <Card class="flex flex-col gap-6">
    <div class="flex items-center gap-3 md:gap-6">
      <SearchField
        label="Search bills"
        value={query.search}
        onsearch={(search) => router.filter({ search })}
      />
      <div class="-mr-3 md:mr-0 md:ml-auto">
        <Select
          label="Sort by"
          icon="sort-mobile"
          options={sortOptions}
          value={query.sort}
          onchange={(sort) => router.filter({ sort })}
        />
      </div>
    </div>

    <!-- Always in the page: a live region only announces changes made after it exists -->
    <p role="status" class="sr-only">
      {#if results.length > 0}
        {results.length} {results.length === 1 ? 'bill' : 'bills'}
      {:else}
        No bills match your search.
      {/if}
    </p>

    {#if results.length > 0}
      <BillTable bills={results} />
    {:else}
      <p class="py-10 text-center text-grey-500">No bills match your search.</p>
    {/if}
  </Card>
</div>
