<script lang="ts">
  import BottomNav from './components/BottomNav.svelte';
  import Footer from './components/Footer.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import { router } from './lib/router.svelte';
  import { routeTitle } from './lib/routes';
  import Budgets from './pages/Budgets.svelte';
  import Overview from './pages/Overview.svelte';
  import Pots from './pages/Pots.svelte';
  import RecurringBills from './pages/RecurringBills.svelte';
  import Transactions from './pages/Transactions.svelte';

  const route = $derived(router.route);

  let main: HTMLElement;
  let shownPage = router.route.page;

  $effect(() => {
    document.title = routeTitle(route);
  });

  // A new page starts at the top with focus on its heading, as a full page load would.
  // Not on first load, and not when only the filters change.
  $effect(() => {
    if (route.page === shownPage) return;
    shownPage = route.page;
    window.scrollTo(0, 0);
    main.querySelector('h1')?.focus({ preventScroll: true });
  });

  // The browser would put #main in the URL, and the router would read it as a page
  function skipToMain(event: MouseEvent) {
    event.preventDefault();
    main.focus();
  }
</script>

<a
  href="#main"
  onclick={skipToMain}
  class="type-4 sr-only z-20 rounded-lg bg-grey-900 px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
>
  Skip to main content
</a>

<div class="lg:flex">
  <header class="[&_:focus-visible]:outline-white">
    <Sidebar current={route.page} />
    <BottomNav current={route.page} />
  </header>

  <!-- Bottom padding = height of the fixed bottom nav, so it never covers the footer -->
  <div
    class="flex min-h-dvh min-w-0 flex-1 flex-col pb-[calc(3.25rem+env(safe-area-inset-bottom))] md:pb-[calc(4.625rem+env(safe-area-inset-bottom))] lg:pb-0"
  >
    <main
      bind:this={main}
      id="main"
      tabindex="-1"
      class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none md:px-10 md:py-8"
    >
      {#if route.page === 'overview'}
        <Overview />
      {:else if route.page === 'transactions'}
        <Transactions query={route.query} />
      {:else if route.page === 'budgets'}
        <Budgets />
      {:else if route.page === 'pots'}
        <Pots />
      {:else if route.page === 'recurring-bills'}
        <RecurringBills query={route.query} />
      {/if}
    </main>
    <Footer />
  </div>
</div>
