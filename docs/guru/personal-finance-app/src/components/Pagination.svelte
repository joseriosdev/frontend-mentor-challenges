<script lang="ts">
  import { pageWindow } from '../lib/transactions';
  import Icon from './Icon.svelte';

  type Props = { page: number; pageCount: number; hrefFor: (page: number) => string };
  let { page, pageCount, hrefFor }: Props = $props();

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
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            class={[
              box,
              'w-9 min-[23.4375rem]:w-10',
              item === page ? 'border-grey-900 bg-grey-900 text-white' : [idle, hover],
            ]}
          >
            {item}
          </a>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<nav aria-label="Pagination" class="flex items-center justify-between gap-1">
  {@render arrow('prev', page - 1)}
  <!-- Only one of the two lists is displayed, so only one is read and focused -->
  {@render pages(pageWindow(page, pageCount), 'flex md:hidden')}
  {@render pages(everyPage, 'hidden md:flex')}
  {@render arrow('next', page + 1)}
</nav>
