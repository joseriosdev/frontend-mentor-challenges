<script lang="ts">
  import Card from '../components/Card.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import Pagination from '../components/Pagination.svelte';
  import SearchField from '../components/SearchField.svelte';
  import Select from '../components/Select.svelte';
  import TransactionTable from '../components/TransactionTable.svelte';
  import { CATEGORIES, PAGE_SIZE, SORTS } from '../lib/constants';
  import { router } from '../lib/router.svelte';
  import { routeTo, toHash } from '../lib/routes';
  import { transactions } from '../lib/seed';
  import { paginate, queryTransactions } from '../lib/transactions';
  import type { Category, ListQuery } from '../lib/types';

  const sortOptions = SORTS.map(({ id, label }) => ({ value: id, label }));
  const categoryOptions: { value: Category | null; label: string }[] = [
    { value: null, label: 'All Transactions' },
    ...CATEGORIES.map((category) => ({ value: category, label: category })),
  ];

  // Everything on this page is derived from the URL: there is no list state to keep in sync
  let { query }: { query: ListQuery } = $props();

  const results = $derived(queryTransactions(transactions, query));
  const current = $derived(paginate(results, query.page, PAGE_SIZE));

  let searchField: SearchField;
  let list = $state<HTMLElement>();

  // On a phone the pagination is a screen below the first row
  function showListTop() {
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: 'start' });
  }

  function hrefFor(page: number): string {
    return toHash({ page: 'transactions', query: { ...query, page } });
  }
</script>

<PageHeader title="Transactions" />

<Card class="flex flex-col gap-6">
  <div class="flex items-center gap-3 md:gap-6">
    <SearchField
      bind:this={searchField}
      label="Search transaction"
      value={query.search}
      onsearch={(search) => router.filter({ search })}
    />
    <div class="-mr-3 flex md:mr-0 md:ml-auto md:gap-6">
      <Select
        label="Sort by"
        icon="sort-mobile"
        options={sortOptions}
        value={query.sort}
        onchange={(sort) => router.filter({ sort })}
      />
      <Select
        label="Category"
        icon="filter-mobile"
        options={categoryOptions}
        value={query.category}
        onchange={(category) => router.filter({ category })}
      />
    </div>
  </div>

  <!-- Always in the page: a live region only announces changes made after it exists -->
  <p role="status" class="sr-only">
    {#if results.length > 0}
      {results.length} {results.length === 1 ? 'transaction' : 'transactions'}, page {current.page} of {current.pageCount}
    {:else}
      No transactions match your search.
    {/if}
  </p>

  {#if results.length > 0}
    <div bind:this={list} class="scroll-mt-6">
      <TransactionTable transactions={current.items} />
    </div>
    <div class="pt-6">
      <Pagination page={current.page} pageCount={current.pageCount} {hrefFor} onpointerchange={showListTop} />
    </div>
  {:else}
    <div class="py-10 text-center text-grey-500">
      <p>No transactions match your search.</p>
      <!-- This link disappears with the empty state, so the focus moves to the search field -->
      <a href={toHash(routeTo('transactions'))} onclick={() => searchField.focus()} class="mt-2 inline-block font-bold text-grey-900 underline hover:no-underline">
        Clear filters
      </a>
    </div>
  {/if}
</Card>
