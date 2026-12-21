<script lang="ts">
  import ChartPie from '@lucide/svelte/icons/chart-pie';
  import Coins from '@lucide/svelte/icons/coins';
  import Handshake from '@lucide/svelte/icons/handshake';
  import Split from '@lucide/svelte/icons/split';
  import type { ComponentProps } from 'svelte';
  import BalanceCard from '../components/balances/BalanceCard.svelte';
  import ExpenseSummary from '../components/expenses/ExpenseSummary.svelte';
  import SiteHeader from '../components/shell/SiteHeader.svelte';
  import Button from '../components/ui/Button.svelte';
  import { CATEGORY_LOOK } from '../lib/categories';
  import { formatDay } from '../lib/domain/dates';
  import { toHash } from '../lib/routes';

  const guest = toHash({ page: 'guest' });

  const features = [
    {
      Icon: Split,
      title: 'Split it your way',
      text: 'Equally, by exact amounts, by percentage or by shares, and every split adds up to the last cent.',
    },
    {
      Icon: Coins,
      title: 'Any currency, real rates',
      text: 'Log each expense in the currency you paid, and see it converted to the one your group uses.',
    },
    {
      Icon: Handshake,
      title: 'Fewer payments',
      text: 'A tangle of small debts becomes the shortest list of payments that squares everyone up.',
    },
    {
      Icon: ChartPie,
      title: 'See where it goes',
      text: 'Charts by category, by person and over time show what the group really spends on.',
    },
  ];

  // A static piece of the sample group "Trip to Japan", with its real numbers
  const expenses: ComponentProps<typeof ExpenseSummary>[] = [
    { description: 'Convenience store runs', amount: 8340, currency: 'JPY', payer: { name: 'Sam Rivera', color: '#EC4899' }, date: formatDay('2024-03-27'), category: CATEGORY_LOOK.Groceries },
    { description: 'Osaka Castle entry', amount: 2400, currency: 'JPY', payer: { name: 'Jordan Park', color: '#F59E0B' }, date: formatDay('2024-03-26'), category: CATEGORY_LOOK.Entertainment },
    { description: 'Izakaya dinner in Dotonbori', amount: 42600, currency: 'JPY', payer: { name: 'Alex Chen', color: '#6366F1' }, date: formatDay('2024-03-25'), category: CATEGORY_LOOK['Food & Drink'] },
  ];
</script>

<svelte:head><title>Expense Splitter: split expenses, settle up, stay friends</title></svelte:head>

<SiteHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-page px-4 pb-16 md:px-6">
  <section class="grid items-center gap-12 py-10 md:py-16 lg:grid-cols-2 lg:py-24">
    <div>
      <h1 tabindex="-1" class="text-3xl font-extrabold tracking-tight">
        <!-- Lines only break between sentences -->
        <span class="inline-block">Split expenses.</span>
        <span class="inline-block">Settle up.</span>
        <span class="inline-block">Stay friends.</span>
      </h1>
      <p class="mt-4 max-w-[34rem] text-text-secondary">
        Log who paid, split it any way you like, and see exactly who owes whom, in any currency.
      </p>
      <Button variant="primary" href={guest} class="mt-8 w-full md:w-auto md:min-w-44">Try as guest</Button>
      <p class="mt-3 text-sm text-text-tertiary">No account needed. Explore 5 sample groups.</p>
    </div>

    <!-- Built from the app's own components, so it stays sharp and follows the theme -->
    <div aria-hidden="true" class="space-y-4">
      <BalanceCard net={21646} paid={112304} share={75658} currency="USD" />
      <div class="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
        {#each expenses as expense (expense.description)}
          <div class="px-4 py-3"><ExpenseSummary {...expense} /></div>
        {/each}
      </div>
    </div>
  </section>

  <section aria-labelledby="features" class="border-t border-border py-12 md:py-16">
    <h2 id="features" class="text-xl font-bold">Made for trips, roommates and shared lunches</h2>
    <ul class="mt-8 grid gap-8 md:grid-cols-2 wide:grid-cols-4">
      {#each features as { Icon, title, text } (title)}
        <li>
          <Icon size={20} strokeWidth={1.75} class="text-accent" aria-hidden="true" />
          <h3 class="mt-3 font-semibold">{title}</h3>
          <p class="mt-1 text-sm text-text-secondary">{text}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section
    aria-labelledby="try"
    class="flex flex-col gap-6 rounded-lg border border-border bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-10"
  >
    <div>
      <h2 id="try" class="text-xl font-bold">Try it with real numbers</h2>
      <p class="mt-1 text-text-secondary">
        The sample groups include a trip with 13 expenses in 3 currencies, and a flat with rent and bills.
      </p>
    </div>
    <Button variant="primary" href={guest} class="shrink-0 md:min-w-44">Try as guest</Button>
  </section>
</main>
