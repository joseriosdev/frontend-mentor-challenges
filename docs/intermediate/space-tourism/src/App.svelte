<script lang="ts">
  import { tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import Header from './components/Header.svelte';
  import { content } from './lib/content';
  import { motion } from './lib/motion';
  import { router } from './lib/router.svelte';
  import { routeTitle } from './lib/routes';
  import type { PageId } from './lib/types';
  import CrewPage from './pages/CrewPage.svelte';
  import DestinationPage from './pages/DestinationPage.svelte';
  import HomePage from './pages/HomePage.svelte';
  import TechnologyPage from './pages/TechnologyPage.svelte';

  // Full class names, so Tailwind finds them when it scans this file
  const BACKGROUNDS: Record<PageId, string> = {
    home: 'bg-home',
    destination: 'bg-destination',
    crew: 'bg-crew',
    technology: 'bg-technology',
  };

  let main: HTMLElement;

  const route = $derived(router.route);
  // A primitive $derived only notifies when the page changes, not on tab changes
  const page = $derived(route.page);

  $effect(() => {
    document.title = routeTitle(route, content);
  });

  // After a page change (not on first load), move focus to the new page's h1
  // so keyboard and screen-reader users start reading the new page.
  let firstLoad = true;
  $effect(() => {
    void page;
    if (firstLoad) {
      firstLoad = false;
      return;
    }
    tick().then(() => {
      window.scrollTo(0, 0);
      main.querySelector<HTMLElement>('h1')?.focus();
    });
  });

  // '#main' would be read as a route, so the skip link moves focus itself
  function skipToContent(event: MouseEvent) {
    event.preventDefault();
    main.focus();
  }
</script>

<a
  href="#main"
  onclick={skipToContent}
  class="sr-only bg-white px-4 py-2 text-blue-900 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
>
  Skip to content
</a>

<div
  class="grid min-h-dvh grid-rows-[auto_1fr_auto] overflow-x-clip bg-blue-900 bg-cover bg-center bg-no-repeat {BACKGROUNDS[page]}"
>
  <Header />

  <main id="main" tabindex="-1" bind:this={main}>
    {#key page}
      <div class="h-full" in:fade={motion(300)}>
        {#if route.page === 'home'}
          <HomePage />
        {:else if route.page === 'destination'}
          <DestinationPage tab={route.tab} />
        {:else if route.page === 'crew'}
          <CrewPage tab={route.tab} />
        {:else}
          <TechnologyPage tab={route.tab} />
        {/if}
      </div>
    {/key}
  </main>

  <footer class="py-2 text-center text-xs text-white/50">
    Challenge by
    <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener noreferrer" class="underline hover:text-white">Frontend Mentor</a>.
    Coded by
    <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener noreferrer" class="underline hover:text-white">joseriosdev</a>
    |
    <a href="https://www.biblegateway.com/passage/?search=Revelation%2020%3A15&amp;version=ESV" target="_blank" rel="noopener noreferrer" class="underline hover:text-white verse">Revelation 20:15<span class="verse-tip">“And if anyone's name was not found written in the book of life, he was thrown into the lake of fire.”</span></a>
  </footer>
</div>
