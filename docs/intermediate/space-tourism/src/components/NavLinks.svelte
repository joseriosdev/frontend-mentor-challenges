<script lang="ts">
  import { router } from '../lib/router.svelte';
  import { PAGES } from '../lib/routes';

  type Props = {
    /** 'bar': the frosted bar (tablet/desktop); 'menu': the mobile dialog */
    variant: 'bar' | 'menu';
    onnavigate?: () => void;
  };

  let { variant, onnavigate }: Props = $props();
</script>

<ul class={variant === 'bar' ? 'flex h-full gap-9 lg:gap-12' : 'flex flex-col gap-8'}>
  {#each PAGES as page (page.id)}
    <li class={{ 'h-full': variant === 'bar' }}>
      <a
        href={page.id === 'home' ? '#/' : `#/${page.id}`}
        aria-current={router.route.page === page.id ? 'page' : undefined}
        onclick={onnavigate}
        class={[
          'type-nav flex items-center gap-3 border-transparent text-white motion-safe:transition-colors',
          variant === 'bar'
            ? 'h-full border-y-[3px] hover:border-b-white/50 aria-[current=page]:border-b-white'
            : 'border-r-4 py-1 hover:border-r-white/50 aria-[current=page]:border-r-white',
        ]}
      >
        <!-- The number is decoration: links are named "Home", "Destination"... -->
        <span aria-hidden="true" class={['font-bold', { 'hidden lg:inline': variant === 'bar' }]}>
          {page.number}
        </span>
        {page.label}
      </a>
    </li>
  {/each}
</ul>
