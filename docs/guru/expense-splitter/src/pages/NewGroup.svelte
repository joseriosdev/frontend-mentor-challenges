<script lang="ts">
  import GroupForm from '../components/groups/GroupForm.svelte';
  import type { Repo } from '../lib/data/repo';
  import type { Group } from '../lib/domain/types';
  import { router } from '../lib/router.svelte';
  import { toHash } from '../lib/routes';
  import { groups } from '../lib/stores/groups.svelte';
  import { toasts } from '../lib/stores/toasts.svelte';

  let { repo }: { repo: Repo } = $props();

  async function create(group: Group): Promise<string | null> {
    const result = await groups.create(repo, group);
    if (!result.ok) {
      return result.error === 'rejected'
        ? 'Check the names: each member needs a different one.'
        : "The group couldn't be created. Check your connection and try again.";
    }
    // Replaced: Back from the new group shouldn't return to a form that was already sent
    router.replace({ page: 'group', groupId: group.id, tab: 'expenses' });
    toasts.show({ message: `${group.name} is ready. Add its first expense.` });
    return null;
  }

  const cancel = () => router.replace({ page: 'groups' });
</script>

<svelte:head><title>New group · Expense Splitter</title></svelte:head>

<main id="main" tabindex="-1" class="mx-auto w-full max-w-2xl px-4 pt-4 pb-16 md:px-6 lg:pt-8">
  <nav aria-label="Breadcrumb" class="mb-2 text-sm text-text-tertiary">
    <ol class="flex flex-wrap items-center gap-1.5">
      <li><a href={toHash({ page: 'groups' })} class="underline-offset-2 hover:text-text-primary hover:underline">Groups</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page" class="text-text-secondary">New group</li>
    </ol>
  </nav>
  <h1 tabindex="-1" class="text-2xl font-extrabold tracking-tight">New group</h1>
  <p class="mt-1 mb-6 text-text-secondary">Who shares the costs, and in which currency you settle up.</p>

  <div class="rounded-lg border border-border bg-surface p-4 md:p-6">
    <GroupForm oncreate={create} oncancel={cancel} />
  </div>
</main>
