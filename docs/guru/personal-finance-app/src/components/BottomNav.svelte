<script lang="ts">
  import { PAGES, routeTo, toHash } from '../lib/routes';
  import type { PageId } from '../lib/types';
  import Icon from './Icon.svelte';

  let { current }: { current: PageId } = $props();
</script>

<nav
  aria-label="Main"
  class="fixed inset-x-0 bottom-0 z-10 rounded-t-lg bg-grey-900 px-4 pt-2 pb-[env(safe-area-inset-bottom)] md:px-10 lg:hidden"
>
  <ul class="flex justify-between">
    {#each PAGES as { id, label } (id)}
      <li class="max-w-26 flex-1">
        <a
          href={toHash(routeTo(id))}
          aria-current={id === current ? 'page' : undefined}
          class={[
            'flex h-11 flex-col items-center justify-center gap-1 rounded-t-lg border-b-4 pt-1 motion-safe:transition-colors md:h-16.5',
            id === current
              ? 'border-green bg-beige-100 text-grey-900'
              : 'border-transparent text-grey-300 hover:text-white forced-colors:border-[Canvas]',
          ]}
        >
          <span class="flex size-6 items-center justify-center">
            <Icon name={`nav-${id}`} class={id === current ? 'text-green' : ''} />
          </span>
          <span class="type-5 sr-only font-bold whitespace-nowrap md:not-sr-only">{label}</span>
        </a>
      </li>
    {/each}
  </ul>
</nav>
