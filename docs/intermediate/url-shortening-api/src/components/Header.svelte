<script lang="ts">
  import Logo from './Logo.svelte';

  const links = ['Features', 'Pricing', 'Resources'];

  let open = $state(false);
  let header = $state<HTMLElement>();
  let toggle = $state<HTMLButtonElement>();

  function close(returnFocus = false) {
    open = false;
    if (returnFocus) toggle?.focus();
  }

  // Escape closes the menu and puts focus back on the button that opened it
  function handleKeydown(event: KeyboardEvent) {
    if (open && event.key === 'Escape') close(true);
  }

  // A click anywhere outside the header closes the menu
  function handleWindowClick(event: MouseEvent) {
    if (open && header && !header.contains(event.target as Node)) close();
  }
</script>

<svelte:window onkeydown={handleKeydown} onclick={handleWindowClick} />

<header bind:this={header} class="page relative flex items-center pt-10 lg:pt-12">
  <a href="./" aria-label="Shortly home" class="shrink-0 text-gray-950">
    <Logo />
  </a>

  <!-- Desktop navigation -->
  <nav aria-label="Main" class="hidden lg:ml-11 lg:flex lg:flex-1 lg:items-center">
    <ul class="flex gap-8">
      {#each links as link (link)}
        <li>
          <a href="#top" class="text-[0.9375rem] font-bold text-gray-500 motion-safe:transition-colors hover:text-gray-900">
            {link}
          </a>
        </li>
      {/each}
    </ul>
    <div class="ml-auto flex items-center gap-9">
      <a href="#top" class="text-[0.9375rem] font-bold text-gray-500 motion-safe:transition-colors hover:text-gray-900">Login</a>
      <a href="#top" class="btn rounded-full px-6 py-2 text-[0.9375rem]">Sign Up</a>
    </div>
  </nav>

  <!-- Mobile: a disclosure button that shows or hides the panel below -->
  <button
    bind:this={toggle}
    type="button"
    class="ml-auto p-1 text-gray-500 lg:hidden"
    aria-label="Menu"
    aria-expanded={open}
    aria-controls="mobile-menu"
    onclick={() => (open = !open)}
  >
    <svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true" focusable="false">
      <rect width="24" height="3" fill="currentColor" />
      <rect y="7.5" width="24" height="3" fill="currentColor" />
      <rect y="15" width="24" height="3" fill="currentColor" />
    </svg>
  </button>

  <nav
    id="mobile-menu"
    aria-label="Main"
    hidden={!open}
    class="focus-light absolute inset-x-6 top-full z-20 mt-6 rounded-[0.625rem] bg-purple-950 px-6 py-10 text-center text-lg font-bold text-white lg:hidden"
  >
    <ul class="grid gap-7">
      {#each links as link (link)}
        <li><a href="#top" class="hover:underline" onclick={() => close()}>{link}</a></li>
      {/each}
    </ul>
    <hr class="my-7 border-gray-500/25" />
    <a href="#top" class="hover:underline" onclick={() => close()}>Login</a>
    <a href="#top" class="btn mt-6 w-full rounded-full py-2.5" onclick={() => close()}>Sign Up</a>
  </nav>
</header>
