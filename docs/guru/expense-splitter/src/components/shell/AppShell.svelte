<script lang="ts">
  import Menu from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import { onMount, type Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import type { Repo } from '../../lib/data/repo';
  import { router } from '../../lib/router.svelte';
  import { toHash } from '../../lib/routes';
  import { groups } from '../../lib/stores/groups.svelte';
  import Logo from '../ui/Logo.svelte';
  import Toast from '../ui/Toast.svelte';
  import Footer from './Footer.svelte';
  import Sidebar from './Sidebar.svelte';
  import ThemeSwitch from './ThemeSwitch.svelte';

  let { repo, children }: { repo: Repo; children: Snippet } = $props();

  // Mounted once for every #/app page, so the sidebar loads its groups only once
  onMount(() => void groups.load(repo));

  let drawer = $state<HTMLDialogElement>();
  let drawerOpen = $state(false);
  const desktop = new MediaQuery('min-width: 64rem');

  // The top bar names the group being viewed, as the sidebar does on desktop
  const title = $derived.by(() => {
    const route = router.route;
    if ((route.page !== 'group' && route.page !== 'groupSettings') || groups.state.status !== 'ready') return null;
    return groups.state.groups.find(({ id }) => id === route.groupId)?.name ?? null;
  });

  function openDrawer() {
    drawerOpen = true;
  }

  // showModal() makes the rest of the page inert, traps focus and closes on Escape. When the
  // dialog closes, the browser returns focus to the menu button that opened it.
  $effect(() => {
    if (drawerOpen && drawer && !drawer.open) drawer.showModal();
  });

  // Widening the window past lg shows the permanent sidebar: the drawer has no reason to stay
  $effect(() => {
    if (desktop.current && drawerOpen) drawer?.close();
  });

  /**
   * A link closes the drawer before the hash changes. Closing returns focus to the menu
   * button, and only then does the new page move it to its heading.
   */
  function onDrawerClick(event: MouseEvent) {
    const target = event.target as Element;
    // The dialog itself is only hit on the backdrop: its content fills it
    if (target === drawer || target.closest('a')) drawer?.close();
  }
</script>

<div class="lg:grid lg:grid-cols-[var(--spacing-sidebar)_minmax(0,1fr)]">
  <aside class="sticky top-0 hidden h-dvh border-r border-border bg-bg-secondary lg:block">
    <Sidebar />
  </aside>

  <div class="flex min-h-dvh min-w-0 flex-col">
    <header class="flex items-center gap-2 border-b border-border bg-bg-secondary px-2 py-1 lg:hidden">
      <button
        type="button"
        class="grid size-11 shrink-0 place-items-center rounded-md text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        onclick={openDrawer}
      >
        <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        <span class="sr-only">Open menu</span>
      </button>
      {#if title}
        <span class="min-w-0 flex-1 truncate font-semibold">{title}</span>
      {:else}
        <a href={toHash({ page: 'groups' })} class="flex min-h-11 min-w-0 flex-1 items-center rounded-md">
          <Logo />
        </a>
      {/if}
      <ThemeSwitch />
    </header>

    {@render children()}

    <Footer />
  </div>
</div>

<Toast />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: Escape is the keyboard way out, handled by the dialog itself -->
<dialog
  bind:this={drawer}
  onclose={() => (drawerOpen = false)}
  onclick={onDrawerClick}
  aria-label="Menu"
  class="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-border bg-bg-secondary p-0 text-text-primary backdrop:bg-[rgb(0_0_0/0.55)] lg:hidden"
>
  {#if drawerOpen}
    <div class="relative h-full">
      <button
        type="button"
        class="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-md text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
        onclick={() => drawer?.close()}
      >
        <X size={20} strokeWidth={1.75} aria-hidden="true" />
        <span class="sr-only">Close menu</span>
      </button>
      <Sidebar />
    </div>
  {/if}
</dialog>
