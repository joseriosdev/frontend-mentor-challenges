<script lang="ts">
  import AppShell from './components/shell/AppShell.svelte';
  import Footer from './components/shell/Footer.svelte';
  import { router } from './lib/router.svelte';
  import { pageKey } from './lib/routes';
  import { session } from './lib/stores/session.svelte';
  import Group from './pages/Group.svelte';
  import Groups from './pages/Groups.svelte';
  import GroupSettings from './pages/GroupSettings.svelte';
  import Landing from './pages/Landing.svelte';
  import NewGroup from './pages/NewGroup.svelte';
  import NotFound from './pages/NotFound.svelte';

  const route = $derived(router.route);
  const inApp = $derived(
    route.page === 'groups' || route.page === 'group' || route.page === 'newGroup' || route.page === 'groupSettings',
  );

  // Redirects: the routes that are not pages, and the pages that need a session
  $effect.pre(() => {
    if (route.page === 'guest') {
      session.startGuest();
      router.replace({ page: 'groups' });
    } else if (inApp && session.current.status === 'signedOut') {
      router.replace({ page: 'landing' });
    }
  });

  // A page change moves focus to its heading, as a full page load would. Not on the first
  // load, and not between tabs of one group.
  let shown = pageKey(router.route);
  $effect(() => {
    const key = pageKey(route);
    if (key === shown) return;
    shown = key;
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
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

{#if inApp && session.current.status === 'guest'}
  {const repo = $derived(session.current.repo)}
  <!-- One shell for every app page: moving between groups doesn't reload the sidebar -->
  <AppShell {repo}>
    {#if route.page === 'group'}
      <!-- A new page for each group, so nothing of the previous one is left on screen -->
      {#key route.groupId}
        <Group {repo} groupId={route.groupId} tab={route.tab} filters={route.filters} form={route.form} />
      {/key}
    {:else if route.page === 'groupSettings'}
      {#key route.groupId}
        <GroupSettings {repo} groupId={route.groupId} />
      {/key}
    {:else if route.page === 'newGroup'}
      <NewGroup {repo} />
    {:else}
      <Groups {repo} />
    {/if}
  </AppShell>
{:else}
  <div class="flex min-h-dvh flex-col">
    {#if route.page === 'landing'}
      <Landing />
    {:else if route.page === 'notFound'}
      <NotFound />
    {/if}

    <Footer />
  </div>
{/if}
