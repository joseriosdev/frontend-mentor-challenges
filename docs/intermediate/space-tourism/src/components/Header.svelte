<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import iconClose from '../assets/shared/icon-close.svg';
  import iconHamburger from '../assets/shared/icon-hamburger.svg';
  import logo from '../assets/shared/logo.svg';
  import NavLinks from './NavLinks.svelte';

  let dialog: HTMLDialogElement;

  // The dialog only exists below md. If the window grows while it is open, close it:
  // otherwise the page would stay inert behind a dialog hidden by CSS.
  const tabletUp = new MediaQuery('width >= 48rem');
  $effect(() => {
    if (tabletUp.current) dialog.close();
  });

  // The panel content fills the dialog box, so a click whose target is the
  // <dialog> itself can only be a click on its ::backdrop (outside the panel).
  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === dialog) dialog.close();
  }
</script>

<header class="flex items-center justify-between p-6 md:p-0 md:pl-10 lg:pt-10 lg:pl-14">
  <a href="#/" aria-label="Space tourism home" class="shrink-0 rounded-full">
    <img src={logo} alt="" width="48" height="48" class="size-10 md:size-12" />
  </a>

  <span aria-hidden="true" class="relative z-10 -mr-8 ml-16 hidden h-px flex-1 bg-white/25 lg:block"></span>

  <nav aria-label="Main" class="hidden h-24 bg-white/4 px-12 backdrop-blur-2xl md:block lg:px-16 xl:pr-40 xl:pl-30">
    <NavLinks variant="bar" />
  </nav>

  <button
    type="button"
    aria-label="Open menu"
    aria-haspopup="dialog"
    class="md:hidden hover:opacity-75 motion-safe:transition-opacity"
    onclick={() => dialog.showModal()}
  >
    <img src={iconHamburger} alt="" width="24" height="21" />
  </button>

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <!-- (backdrop click is a mouse extra; keyboard users close it with Escape or the close button) -->
  <dialog
    bind:this={dialog}
    aria-label="Menu"
    onclick={closeOnBackdrop}
    class="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-64 max-w-[calc(100%-3rem)] bg-white/4 text-white backdrop-blur-2xl backdrop:bg-transparent md:hidden"
  >
    <div class="h-full pt-8 pl-8">
      <button
        type="button"
        aria-label="Close menu"
        class="mr-6 ml-auto block hover:opacity-75 motion-safe:transition-opacity"
        onclick={() => dialog.close()}
      >
        <img src={iconClose} alt="" width="20" height="21" />
      </button>
      <nav aria-label="Main mobile" class="mt-16">
        <NavLinks variant="menu" onnavigate={() => dialog.close()} />
      </nav>
    </div>
  </dialog>
</header>
