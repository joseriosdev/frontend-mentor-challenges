<script lang="ts">
  import { pageWindow } from '../lib/transactions';
  import Icon from './Icon.svelte';

  type Props = {
    page: number;
    pageCount: number;
    hrefFor: (page: number) => string;
    /** Called after a mouse click or a tap changed the page, to scroll the list into view. */
    onpointerchange?: () => void;
  };
  let { page, pageCount, hrefFor, onpointerchange }: Props = $props();

  let nav: HTMLElement;
  // How the user asked for the next page. Stays null for Back and Forward, which must not move anything.
  let requestedBy: 'pointer' | 'keyboard' | null = null;

  function request(event: MouseEvent, target: number) {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (opensElsewhere || target === page) return;
    requestedBy = event.detail === 0 ? 'keyboard' : 'pointer'; // Enter on a link is a click with detail 0
  }

  // Runs once the new page is in the DOM
  $effect(() => {
    void page;
    if (requestedBy === null) return;
    const pointer = requestedBy === 'pointer';
    requestedBy = null;

    // Prev and Next stop being links at the ends, and removing a focused link loses the focus
    if (document.activeElement === document.body) {
      const links = nav.querySelectorAll<HTMLElement>('[aria-current="page"]');
      [...links].find((link) => link.offsetParent !== null)?.focus({ preventScroll: true });
    }
    // Only for the pointer: scrolling away would push the keyboard's focus off the screen
    if (pointer) onpointerchange?.();
  });

  const everyPage = $derived(Array.from({ length: pageCount }, (_, index) => index + 1));

  const box = 'flex h-9 items-center justify-center rounded-lg border min-[23.4375rem]:h-10';
  const idle = 'border-beige-500';
  const hover = 'hover:bg-beige-500 hover:text-white motion-safe:transition-colors';
  const arrowBox = 'w-10 gap-4 min-[23.4375rem]:w-12 md:w-auto md:px-4';
</script>

{#snippet arrow(direction: 'prev' | 'next', target: number)}
  {#snippet content()}
    {#if direction === 'prev'}<Icon name="caret-left" class="text-grey-500 group-hover:text-white md:mx-1" />{/if}
    <span class="sr-only md:not-sr-only">{direction === 'prev' ? 'Prev' : 'Next'}</span>
    {#if direction === 'next'}<Icon name="caret-right" class="text-grey-500 group-hover:text-white md:mx-1" />{/if}
  {/snippet}

  {#if target >= 1 && target <= pageCount}
    <a
      href={hrefFor(target)}
      onclick={(event) => request(event, target)}
      aria-label={direction === 'prev' ? 'Previous page' : 'Next page'}
      class={['group', box, arrowBox, idle, hover]}
    >
      {@render content()}
    </a>
  {:else}
    <span aria-disabled="true" class={[box, arrowBox, idle, 'cursor-not-allowed opacity-50']}>
      {@render content()}
    </span>
  {/if}
{/snippet}

{#snippet pages(items: (number | 'gap')[], visibility: string)}
  <ul class={['gap-1 min-[23.4375rem]:gap-2', visibility]}>
    {#each items as item, index (item === 'gap' ? `gap-${index}` : item)}
      <li>
        {#if item === 'gap'}
          <span aria-hidden="true" class={[box, idle, 'w-9 min-[23.4375rem]:w-10']}>…</span>
        {:else}
          <a
            href={hrefFor(item)}
            onclick={(event) => request(event, item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            class={[
              box,
              'w-9 min-[23.4375rem]:w-10',
              item === page ? 'border-grey-900 bg-grey-900 text-white forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]' : [idle, hover],
            ]}
          >
            {item}
          </a>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<nav bind:this={nav} aria-label="Pagination" class="flex items-center justify-between gap-1">
  {@render arrow('prev', page - 1)}
  <!-- Only one of the two lists is displayed, so only one is read and focused -->
  {@render pages(pageWindow(page, pageCount), 'flex md:hidden')}
  {@render pages(everyPage, 'hidden md:flex')}
  {@render arrow('next', page + 1)}
</nav>
