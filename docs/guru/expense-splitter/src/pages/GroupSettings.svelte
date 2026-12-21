<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import CategoryManager from '../components/groups/CategoryManager.svelte';
  import MemberList from '../components/groups/MemberList.svelte';
  import Button from '../components/ui/Button.svelte';
  import Dialog from '../components/ui/Dialog.svelte';
  import Skeleton from '../components/ui/Skeleton.svelte';
  import type { Repo, RepoError } from '../lib/data/repo';
  import { canDeleteGroup, checkGroupName, DESCRIPTION_MAX, textErrorText } from '../lib/domain/groups';
  import { crossRate, formatRate } from '../lib/domain/rates';
  import { simplifyDebts } from '../lib/domain/simplify';
  import { CURRENCIES, type Currency, type CustomCategory, type Member } from '../lib/domain/types';
  import { router } from '../lib/router.svelte';
  import { toHash } from '../lib/routes';
  import { GroupStore } from '../lib/stores/group.svelte';
  import { rates } from '../lib/stores/rates.svelte';
  import { toasts } from '../lib/stores/toasts.svelte';

  let { repo, groupId }: { repo: Repo; groupId: string } = $props();

  // Remounted for each group by App.svelte, so the store is made once (see Group.svelte)
  const store = untrack(() => new GroupStore(repo, groupId));
  onMount(() => void store.load());

  const view = $derived(store.state);
  const title = $derived(view.status === 'ready' ? `Settings · ${view.group.name}` : 'Group settings');
  const failed = (error: RepoError) =>
    error === 'rejected' ? 'That change breaks a rule of the group.' : "It couldn't be saved. Check your connection and try again.";

  // ---- Details --------------------------------------------------------------------------

  let name = $state('');
  let description = $state('');
  let detailsSubmitted = $state(false);
  let detailsMessage = $state<string | null>(null);
  // Filled once the group arrives; after that the fields belong to the person typing
  let filled = false;
  $effect(() => {
    if (view.status === 'ready' && !filled) {
      filled = true;
      untrack(() => {
        name = view.group.name;
        description = view.group.description;
        currency = view.group.currency;
      });
    }
  });

  const nameCheck = $derived(checkGroupName(name));
  const nameError = $derived(detailsSubmitted && !nameCheck.ok ? textErrorText(nameCheck.error, 'group name') : null);
  const descriptionError = $derived(description.trim().length > DESCRIPTION_MAX ? `Keep it under ${DESCRIPTION_MAX} characters.` : null);

  async function saveDetails(event: SubmitEvent) {
    event.preventDefault();
    detailsSubmitted = true;
    detailsMessage = null;
    if (!nameCheck.ok || descriptionError) return;
    const result = await store.updateDetails({ name, description });
    if (result.ok) toasts.show({ message: 'Group details saved.' });
    else detailsMessage = failed(result.error);
  }

  // ---- Currency -------------------------------------------------------------------------

  const currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });
  let currency = $state<Currency>('USD');
  const changing = $derived(view.status === 'ready' && currency !== view.group.currency);
  $effect(() => {
    if (changing) untrack(() => void rates.ensure());
  });
  let currencyBusy = $state(false);

  async function changeCurrency() {
    if (view.status !== 'ready' || !rates.table || currencyBusy) return;
    currencyBusy = true;
    const result = await store.changeCurrency(currency, rates.table.usd);
    currencyBusy = false;
    toasts.show(
      result.ok
        ? { message: `${view.group.name} now uses ${currency}. Every amount was converted at today's rate.` }
        : { message: failed(result.error) },
    );
  }

  // ---- Members and categories -----------------------------------------------------------

  async function saveMember(member: Member) {
    const result = await store.saveMember(member);
    if (!result.ok) return failed(result.error);
    toasts.show({ message: `Saved: ${member.name}.` });
    return null;
  }

  async function removeMember(member: Member) {
    const result = await store.removeMember(member.id);
    if (!result.ok) return failed(result.error);
    toasts.show({
      message:
        result.value === 'archived'
          ? `${member.name} was removed. Past expenses still show them.`
          : `${member.name} was removed.`,
    });
    return null;
  }

  async function saveCategory(category: CustomCategory) {
    const result = await store.saveCategory(category);
    if (!result.ok) return failed(result.error);
    toasts.show({ message: `Saved: ${category.name}.` });
    return null;
  }

  async function deleteCategory(category: CustomCategory) {
    const result = await store.deleteCategory(category.id);
    if (!result.ok) return failed(result.error);
    toasts.show({ message: `${category.name} was deleted.` });
    return null;
  }

  // ---- Deleting the group ---------------------------------------------------------------

  const deletable = $derived(canDeleteGroup(store.balances));
  const paymentsLeft = $derived(simplifyDebts(store.balances).length);
  let deleteOpen = $state(false);

  async function deleteGroup() {
    deleteOpen = false;
    if (view.status !== 'ready') return;
    const name = view.group.name;
    const result = await store.deleteGroup();
    if (!result.ok) return toasts.show({ message: failed(result.error) });
    router.replace({ page: 'groups' });
    toasts.show({ message: `${name} was deleted.` });
  }

  const card = 'rounded-lg border border-border bg-surface';
  const field = 'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base aria-invalid:border-error';
</script>

<svelte:head><title>{title} · Expense Splitter</title></svelte:head>

<main id="main" tabindex="-1" class="mx-auto w-full max-w-3xl px-4 pt-4 pb-16 md:px-6 lg:pt-8">
  <nav aria-label="Breadcrumb" class="mb-2 text-sm text-text-tertiary">
    <ol class="flex flex-wrap items-center gap-1.5">
      <li><a href={toHash({ page: 'groups' })} class="underline-offset-2 hover:text-text-primary hover:underline">Groups</a></li>
      {#if view.status === 'ready'}
        <li aria-hidden="true">/</li>
        <li>
          <a href={toHash({ page: 'group', groupId, tab: 'expenses' })} class="underline-offset-2 hover:text-text-primary hover:underline">
            {view.group.name}
          </a>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" class="text-text-secondary">Settings</li>
      {/if}
    </ol>
  </nav>
  <h1 tabindex="-1" class="text-2xl font-extrabold tracking-tight">
    {view.status === 'notFound' ? 'Group not found' : 'Group settings'}
  </h1>

  {#if view.status === 'ready'}
    {const group = $derived(view.group)}
    <div class="mt-6 space-y-6">
      <section aria-labelledby="details-heading" class={card}>
        <h2 id="details-heading" class="border-b border-border-subtle px-4 py-3 text-lg font-semibold md:px-6">Details</h2>
        <form novalidate onsubmit={saveDetails} class="space-y-4 px-4 py-4 md:px-6">
          {#if detailsMessage}<p role="alert" class="text-sm text-error">{detailsMessage}</p>{/if}
          <div>
            <label for="group-name" class="block text-sm font-medium">Name</label>
            <input
              bind:value={name}
              id="group-name"
              type="text"
              autocomplete="off"
              aria-invalid={nameError ? 'true' : undefined}
              aria-describedby={nameError ? 'group-name-error' : undefined}
              class={field}
            />
            {#if nameError}<p id="group-name-error" class="mt-1 text-sm text-error">{nameError}</p>{/if}
          </div>
          <div>
            <label for="group-description" class="block text-sm font-medium">Description</label>
            <textarea
              bind:value={description}
              id="group-description"
              rows="2"
              aria-invalid={descriptionError ? 'true' : undefined}
              aria-describedby={descriptionError ? 'group-description-error' : undefined}
              class="{field} py-2"
            ></textarea>
            {#if descriptionError}<p id="group-description-error" class="mt-1 text-sm text-error">{descriptionError}</p>{/if}
          </div>
          <div class="flex justify-end"><Button type="submit" variant="primary">Save details</Button></div>
        </form>
      </section>

      <section aria-labelledby="currency-heading" class={card}>
        <h2 id="currency-heading" class="border-b border-border-subtle px-4 py-3 text-lg font-semibold md:px-6">Currency</h2>
        <div class="space-y-3 px-4 py-4 md:px-6">
          <label for="group-currency" class="block text-sm font-medium">Balances are kept in</label>
          <select bind:value={currency} id="group-currency" aria-describedby="currency-explain" class={field}>
            {#each CURRENCIES as code (code)}
              <option value={code}>{code} · {currencyNames.of(code)}</option>
            {/each}
          </select>
          <!-- Polite: the rate and its consequence are read once they are known -->
          <div id="currency-explain" role="status" class="text-sm text-text-secondary">
            {#if changing}
              {#if rates.table}
                <p>
                  Today's rate: <span class="font-mono">{formatRate(crossRate(rates.table.usd, group.currency, currency), group.currency, currency)}</span>.
                </p>
                <p class="mt-1">
                  Every past amount in {view.group.currency} is converted at this rate, so who owes whom stays the same and a
                  settled group stays settled. Amounts can differ by a cent from rounding.
                </p>
              {:else if rates.state.status === 'missing'}
                <p class="text-warning">Exchange rates couldn't be loaded, so the currency can't change now.</p>
              {:else}
                <p>Getting today's exchange rate…</p>
              {/if}
            {/if}
          </div>
          {#if changing}
            <div class="flex flex-wrap justify-end gap-3">
              {#if rates.state.status === 'missing'}
                <Button onclick={() => rates.retry()}>Try again</Button>
              {/if}
              <Button variant="primary" aria-disabled={!rates.table || currencyBusy} onclick={changeCurrency}>
                Convert to {currency}
              </Button>
            </div>
          {/if}
        </div>
      </section>

      <MemberList {group} ledger={view.ledger} onsave={saveMember} onremove={removeMember} />
      <CategoryManager {group} ledger={view.ledger} onsave={saveCategory} ondelete={deleteCategory} />

      <section aria-labelledby="delete-heading" class="{card} border-error/40">
        <h2 id="delete-heading" class="border-b border-border-subtle px-4 py-3 text-lg font-semibold md:px-6">Delete group</h2>
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-6">
          <p id="delete-reason" class="text-sm text-text-secondary">
            {deletable
              ? 'Removes the group with all its expenses and payments.'
              : `Settle up first: ${paymentsLeft} ${paymentsLeft === 1 ? 'payment is' : 'payments are'} still needed.`}
          </p>
          <Button
            variant="danger"
            aria-haspopup="dialog"
            aria-disabled={!deletable}
            aria-describedby="delete-reason"
            class="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            onclick={() => deletable && (deleteOpen = true)}
          >
            Delete group
          </Button>
        </div>
      </section>
    </div>

    <Dialog bind:open={deleteOpen} title="Delete {group.name}?" size="small">
      <p class="text-text-secondary">Its {view.ledger.expenses.length} expenses and {view.ledger.settlements.length} payments go with it. This can't be undone.</p>
      <div class="mt-6 flex justify-end gap-3">
        <!-- svelte-ignore a11y_autofocus: the safe choice gets focus in a destructive confirmation -->
        <Button onclick={() => (deleteOpen = false)} autofocus>Cancel</Button>
        <Button variant="danger" onclick={deleteGroup}>Delete group</Button>
      </div>
    </Dialog>
  {:else if view.status === 'notFound'}
    <p class="mt-2 mb-6 text-text-secondary">This group doesn't exist, or it was deleted.</p>
    <Button variant="primary" href={toHash({ page: 'groups' })}>Back to your groups</Button>
  {:else if view.status === 'failed'}
    <div role="alert" class="mt-6 rounded-lg border border-border bg-surface p-6">
      <p>This group couldn't be loaded. Check your connection and try again.</p>
      <Button class="mt-4" onclick={() => store.load()}>Try again</Button>
    </div>
  {:else}
    <Skeleton class="mt-6 h-64 rounded-lg" />
  {/if}
</main>
