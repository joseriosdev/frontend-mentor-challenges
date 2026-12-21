<script lang="ts">
  import logoLarge from '../assets/icons/logo-large.svg';
  import logoSmall from '../assets/icons/logo-small.svg';
  import { SIDEBAR_KEY } from '../lib/constants';
  import { PAGES, routeTo, toHash } from '../lib/routes';
  import type { PageId } from '../lib/types';
  import Icon from './Icon.svelte';

  let { current }: { current: PageId } = $props();

  let minimized = $state(readMinimized());

  // Storage can be blocked: the sidebar then works, but forgets the choice
  function readMinimized(): boolean {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === 'minimized';
    } catch {
      return false;
    }
  }

  function toggle() {
    minimized = !minimized;
    try {
      localStorage.setItem(SIDEBAR_KEY, minimized ? 'minimized' : 'expanded');
    } catch {
      // see readMinimized
    }
  }
</script>

<div
  class={[
    'sticky top-0 hidden h-dvh flex-col overflow-y-auto rounded-r-2xl bg-grey-900 pb-6 motion-safe:transition-[width] lg:flex',
    minimized ? 'w-22' : 'w-75',
  ]}
>
  <a
    href={toHash(routeTo(PAGES[0].id))}
    aria-label="Personal finance home"
    class="mx-8 mt-10 mb-15.5 w-fit shrink-0"
  >
    <img src={minimized ? logoSmall : logoLarge} alt="" class="h-5.5" />
  </a>

  <nav aria-label="Main">
    <ul class="flex flex-col gap-1">
      {#each PAGES as { id, label } (id)}
        <li class={minimized ? 'pr-2' : 'pr-6'}>
          <a
            href={toHash(routeTo(id))}
            aria-current={id === current ? 'page' : undefined}
            title={minimized ? label : undefined}
            class={[
              'type-3 flex h-14 items-center gap-4 rounded-r-xl border-l-4 pl-7 motion-safe:transition-colors',
              id === current
                ? 'border-green bg-beige-100 text-grey-900'
                : 'border-transparent text-grey-300 hover:text-white forced-colors:border-[Canvas]',
            ]}
          >
            <span class="flex size-6 shrink-0 items-center justify-center">
              <Icon name={`nav-${id}`} class={id === current ? 'text-green' : ''} />
            </span>
            <span class={minimized ? 'sr-only' : 'whitespace-nowrap'}>{label}</span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <button
    type="button"
    onclick={toggle}
    aria-expanded={!minimized}
    aria-label={minimized ? 'Expand menu' : 'Minimize menu'}
    title={minimized ? 'Expand menu' : undefined}
    class="type-3 mt-auto flex h-14 shrink-0 items-center gap-4 pl-8 text-grey-300 hover:text-white motion-safe:transition-colors"
  >
    <span class="flex size-6 shrink-0 items-center justify-center">
      <Icon
        name="minimize-menu"
        class={['motion-safe:transition-transform', minimized && 'rotate-180']}
      />
    </span>
    {#if !minimized}<span class="whitespace-nowrap">Minimize Menu</span>{/if}
  </button>
</div>
