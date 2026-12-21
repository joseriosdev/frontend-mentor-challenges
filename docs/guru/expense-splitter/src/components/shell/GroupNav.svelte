<script lang="ts">
  import { formatSigned, spokenBalance } from '../../lib/domain/money';
  import { router } from '../../lib/router.svelte';
  import { toHash } from '../../lib/routes';
  import { groups } from '../../lib/stores/groups.svelte';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import Skeleton from '../ui/Skeleton.svelte';

  // Rendered in the sidebar and in the drawer: ids must not repeat
  const headingId = $props.id();

  const route = $derived(router.route);
  const currentId = $derived(route.page === 'group' || route.page === 'groupSettings' ? route.groupId : null);

  const item =
    'relative flex min-h-11 items-center justify-between gap-3 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary aria-[current=page]:bg-accent-subtle aria-[current=page]:font-semibold aria-[current=page]:text-text-primary';
  // The bar marks the active item without relying on its background color alone
  const bar =
    'pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent forced-colors:bg-[Highlight]';
</script>

<nav aria-labelledby={headingId}>
  <h2 id={headingId} class="px-3 font-mono text-xs font-medium tracking-wider text-text-tertiary uppercase">
    Groups
  </h2>
  <ul class="mt-2 space-y-0.5">
    <li>
      <a href={toHash({ page: 'groups' })} class={item} aria-current={route.page === 'groups' ? 'page' : undefined}>
        {#if route.page === 'groups'}<span class={bar}></span>{/if}
        All groups
      </a>
    </li>
    {#if groups.state.status === 'ready'}
      {#each groups.state.groups as group (group.id)}
        {const current = $derived(group.id === currentId)}
        <li>
          <a
            href={toHash({ page: 'group', groupId: group.id, tab: 'expenses' })}
            class={item}
            aria-current={current ? 'page' : undefined}
          >
            {#if current}<span class={bar}></span>{/if}
            <span class="min-w-0">{group.name}</span>
            <span
              aria-hidden="true"
              class={[
                'font-mono text-xs whitespace-nowrap tabular-nums',
                group.net > 0 ? 'text-owed' : group.net < 0 ? 'text-owe' : 'text-text-tertiary',
              ]}>{formatSigned(group.net, group.currency, prefs.numberFormat)}</span
            >
            <span class="sr-only">, {spokenBalance(group.net, group.currency)}</span>
          </a>
        </li>
      {/each}
    {:else if groups.state.status === 'loading'}
      {#each { length: 4 }, i (i)}
        <li class="px-3 py-3"><Skeleton class="h-4" /></li>
      {/each}
    {:else}
      <li class="px-3 py-2 text-sm text-text-tertiary">Your groups couldn't be loaded.</li>
    {/if}
  </ul>
</nav>
