<script lang="ts">
  import Footer from './components/shell/Footer.svelte';
  import { router } from './lib/router.svelte';
  import { session } from './lib/stores/session.svelte';
  import Groups from './pages/Groups.svelte';
  import Landing from './pages/Landing.svelte';
  import NotFound from './pages/NotFound.svelte';

  // Redirects: the routes that are not pages, and the pages that need a session
  $effect.pre(() => {
    const { page } = router.route;
    if (page === 'guest') {
      session.startGuest();
      router.replace({ page: 'groups' });
    } else if (page === 'groups' && session.current.status === 'signedOut') {
      router.replace({ page: 'landing' });
    }
  });

  // A page change moves focus to its heading, as a full page load would. Not on the first load.
  let shown = router.route.page;
  $effect(() => {
    const { page } = router.route;
    if (page === shown) return;
    shown = page;
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    scrollTo(0, 0);
  });

  /** A normal #main link would change the hash, which belongs to the router */
  function skipToMain(event: MouseEvent) {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }
</script>

<a
  href="#main"
  onclick={skipToMain}
  class="fixed top-2 left-2 z-50 -translate-y-20 rounded-md bg-accent-solid px-4 py-3 text-sm font-semibold text-on-accent focus:translate-y-0"
>
  Skip to content
</a>

<div class="flex min-h-dvh flex-col">
  {#if router.route.page === 'landing'}
    <Landing />
  {:else if router.route.page === 'groups' && session.current.status === 'guest'}
    <Groups repo={session.current.repo} />
  {:else if router.route.page === 'notFound'}
    <NotFound />
  {/if}

  <Footer />
</div>
