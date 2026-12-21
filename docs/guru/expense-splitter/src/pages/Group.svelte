<script lang="ts">
  import { untrack } from 'svelte';
  import BalanceCard from '../components/balances/BalanceCard.svelte';
  import MemberBalances from '../components/balances/MemberBalances.svelte';
  import Suggestions from '../components/balances/Suggestions.svelte';
  import Timeline from '../components/expenses/Timeline.svelte';
  import GroupStats from '../components/groups/GroupStats.svelte';
  import GroupTabs from '../components/groups/GroupTabs.svelte';
  import Button from '../components/ui/Button.svelte';
  import Skeleton from '../components/ui/Skeleton.svelte';
  import type { Repo } from '../lib/data/repo';
  import { localDay } from '../lib/domain/dates';
  import { toTimeline } from '../lib/domain/timeline';
  import { toHash, type GroupTab } from '../lib/routes';
  import { GroupStore } from '../lib/stores/group.svelte';

  interface Props {
    repo: Repo;
    groupId: string;
    tab: GroupTab;
  }
  let { repo, groupId, tab }: Props = $props();

  // App.svelte remounts this page for each group, so the store is made once per group
  const store = $derived(new GroupStore(repo, groupId));
  $effect(() => {
    const current = store;
    untrack(() => void current.load());
  });

  const state = $derived(store.state);
  // Read once: "today" changing while the page is open would only move a few labels
  const today = localDay(new Date());
  const title = $derived(
    state.status === 'ready' ? state.group.name : state.status === 'notFound' ? 'Group not found' : 'Group',
  );
</script>

<svelte:head><title>{title} · Expense Splitter</title></svelte:head>

<main id="main" tabindex="-1" class="mx-auto w-full max-w-page px-4 pt-4 pb-16 md:px-6 lg:px-8 lg:pt-8">
  <nav aria-label="Breadcrumb" class="mb-2 text-sm text-text-tertiary">
    <ol class="flex flex-wrap items-center gap-1.5">
      <li><a href={toHash({ page: 'groups' })} class="underline-offset-2 hover:text-text-primary hover:underline">Groups</a></li>
      {#if state.status === 'ready'}
        <li aria-hidden="true">/</li>
        <li aria-current="page" class="text-text-secondary">{state.group.name}</li>
      {/if}
    </ol>
  </nav>

  <!--
    One heading for every state: a page change focuses it while the group is still loading,
    and the focus stays on it when the name arrives
  -->
  <h1 tabindex="-1" class="text-2xl font-extrabold tracking-tight">
    {#if state.status === 'loading'}
      <span class="sr-only">Loading group</span>
      <Skeleton class="h-10 w-64 max-w-full" />
    {:else}
      {title}
    {/if}
  </h1>

  {#if state.status === 'ready'}
    <GroupStats group={state.group} ledger={state.ledger} />
    <GroupTabs groupId={state.group.id} current={tab} />

    {#if tab === 'expenses'}
      <!--
        The source order is the mobile order: balance, suggestions, timeline, members. From
        "wide" the areas put the timeline on the left and the cards on the right, so the
        keyboard still moves in reading order.
      -->
      <div
        class="grid gap-6 pt-6 wide:grid-cols-[minmax(0,1fr)_20rem] wide:grid-rows-[auto_auto_1fr] wide:[grid-template-areas:'timeline_balance'_'timeline_suggestions'_'timeline_members']"
      >
        <div class="wide:[grid-area:balance]">
          <BalanceCard
            net={store.selfBalance.net}
            paid={store.selfBalance.paid}
            share={store.selfBalance.share}
            currency={state.group.currency}
            settled={store.settled}
            groupName={state.group.name}
          />
        </div>
        <div class="wide:[grid-area:suggestions]">
          <Suggestions
            group={state.group}
            ledger={state.ledger}
            simplified={store.simplified}
            direct={store.direct}
            settled={store.settled}
          />
        </div>
        <div class="min-w-0 wide:[grid-area:timeline]">
          <Timeline group={state.group} entries={toTimeline(state.ledger)} {today} />
        </div>
        <div class="self-start wide:[grid-area:members]">
          <MemberBalances group={state.group} balances={store.balances} />
        </div>
      </div>
    {:else}
      <p class="py-10 text-center text-text-secondary">
        {tab === 'insights' ? 'Charts and reports' : 'The activity log'} for this group will appear here.
      </p>
    {/if}
  {:else if state.status === 'notFound'}
    <p class="mt-2 mb-6 text-text-secondary">This group doesn't exist, or it was deleted.</p>
    <Button variant="primary" href={toHash({ page: 'groups' })}>Back to your groups</Button>
  {:else if state.status === 'failed'}
    <div role="alert" class="mt-6 rounded-lg border border-border bg-surface p-6">
      <p>This group couldn't be loaded. Check your connection and try again.</p>
      <Button class="mt-4" onclick={() => store.load()}>Try again</Button>
    </div>
  {:else}
    <Skeleton class="mt-3 h-5 w-80 max-w-full" />
    <Skeleton class="mt-6 h-11 w-72 max-w-full" />
  {/if}
</main>
