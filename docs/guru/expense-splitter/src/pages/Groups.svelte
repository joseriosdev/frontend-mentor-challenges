<script lang="ts">
  import { onMount } from 'svelte';
  import GroupCard from '../components/groups/GroupCard.svelte';
  import SiteHeader from '../components/shell/SiteHeader.svelte';
  import Button from '../components/ui/Button.svelte';
  import Money from '../components/ui/Money.svelte';
  import Skeleton from '../components/ui/Skeleton.svelte';
  import type { Repo } from '../lib/data/repo';
  import { groups } from '../lib/stores/groups.svelte';

  let { repo }: { repo: Repo } = $props();

  const load = () => groups.load(repo);
  // Not an $effect: load() reads the state it then changes, so an effect would run forever
  onMount(() => void load());
</script>

<svelte:head><title>Groups · Expense Splitter</title></svelte:head>

<SiteHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-page px-4 pt-4 pb-16 md:px-6">
  <h1 tabindex="-1" class="text-2xl font-extrabold">Groups</h1>

  {#if groups.state.status === 'failed'}
    <div role="alert" class="mt-6 rounded-lg border border-border bg-surface p-6">
      <p>Your groups couldn't be loaded. Check your connection and try again.</p>
      <Button class="mt-4" onclick={load}>Try again</Button>
    </div>
  {:else if groups.state.status === 'loading'}
    <p role="status" class="sr-only">Loading your groups</p>
    <Skeleton class="mt-2 h-6 w-56" />
    <div class="mt-6 grid gap-4 md:grid-cols-2">
      {#each { length: 4 }, i (i)}<Skeleton class="h-60 rounded-lg" />{/each}
    </div>
  {:else}
    {#each groups.overall as { currency, net } (currency)}
      <p class="mt-2 text-text-secondary">
        {#if net === 0}
          Overall, you are settled up in {currency}.
        {:else}
          Overall, {net > 0 ? 'you are owed' : 'you owe'}
          <Money
            amount={Math.abs(net)}
            {currency}
            class={net > 0 ? 'font-semibold text-owed' : 'font-semibold text-owe'}
          />
        {/if}
      </p>
    {/each}
    <ul class="mt-6 grid gap-4 md:grid-cols-2">
      {#each groups.state.groups as group (group.id)}
        <li><GroupCard {group} /></li>
      {/each}
    </ul>
  {/if}
</main>
