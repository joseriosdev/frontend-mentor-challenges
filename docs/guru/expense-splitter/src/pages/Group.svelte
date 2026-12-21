<script lang="ts">
  import Handshake from '@lucide/svelte/icons/handshake';
  import Plus from '@lucide/svelte/icons/plus';
  import Settings from '@lucide/svelte/icons/settings';
  import { onMount, tick, untrack } from 'svelte';
  import BalanceCard from '../components/balances/BalanceCard.svelte';
  import MemberBalances from '../components/balances/MemberBalances.svelte';
  import PaymentForm from '../components/balances/PaymentForm.svelte';
  import Suggestions from '../components/balances/Suggestions.svelte';
  import ExpenseForm from '../components/expenses/ExpenseForm.svelte';
  import Filters from '../components/expenses/Filters.svelte';
  import Timeline from '../components/expenses/Timeline.svelte';
  import GroupStats from '../components/groups/GroupStats.svelte';
  import GroupTabs from '../components/groups/GroupTabs.svelte';
  import Button from '../components/ui/Button.svelte';
  import Dialog from '../components/ui/Dialog.svelte';
  import Skeleton from '../components/ui/Skeleton.svelte';
  import type { Repo } from '../lib/data/repo';
  import type { Debt } from '../lib/domain/balances';
  import { formatDay, localDay } from '../lib/domain/dates';
  import { filterTimeline, hasFilters, NO_FILTERS, type TimelineFilters } from '../lib/domain/filters';
  import { formatMoney, spokenBalance } from '../lib/domain/money';
  import { toTimeline } from '../lib/domain/timeline';
  import { router } from '../lib/router.svelte';
  import { toHash, type ExpenseFormRoute, type GroupTab } from '../lib/routes';
  import type { Expense, Minor, Settlement } from '../lib/domain/types';
  import { memberOf, paidSentence } from '../lib/members';
  import { GroupStore, type PaymentInput } from '../lib/stores/group.svelte';
  import { prefs } from '../lib/stores/prefs.svelte';
  import { toasts } from '../lib/stores/toasts.svelte';

  interface Props {
    repo: Repo;
    groupId: string;
    tab: GroupTab;
    filters: TimelineFilters;
    /** The expense form, open over the Expenses tab: it has its own address */
    form?: ExpenseFormRoute;
  }
  let { repo, groupId, tab, filters, form }: Props = $props();

  /*
    App.svelte remounts this page for each group, so repo and groupId never change while it
    lives: the store is made once. Not a $derived: reading the groupId prop reads the parent's
    whole route, so every filter change would build a new store and load the group again.
  */
  const store = untrack(() => new GroupStore(repo, groupId));
  onMount(() => {
    void store.load();
    // The toast's Undo acts on this page's store. Once the page has gone, that store is stale:
    // the toast goes with it, and the payment can still be deleted from the timeline.
    return () => toasts.dismiss();
  });

  // Not called `state`: Svelte would read `$state` as a store named state
  const view = $derived(store.state);
  // Read once: "today" changing while the page is open would only move a few labels
  const today = localDay(new Date());
  const title = $derived(
    view.status === 'ready' ? view.group.name : view.status === 'notFound' ? 'Group not found' : 'Group',
  );

  // ---- Filters: read from the address, written back to it --------------------------------

  // Replace, not push: each checkbox would otherwise be one more step for Back to undo
  const setFilters = (next: TimelineFilters) => router.replace({ page: 'group', groupId, tab: 'expenses', filters: next });

  const filtered = $derived(view.status === 'ready' ? filterTimeline(view.ledger, filters) : null);
  const result = $derived({
    expenses: filtered?.expenses.length ?? 0,
    payments: filtered?.settlements.length ?? 0,
    total: filtered?.expenses.reduce((sum, { baseAmount }) => sum + baseAmount, 0) ?? 0,
  });

  // ---- Expense form: opened and closed through the address ------------------------------

  const listRoute = () => ({ page: 'group' as const, groupId, tab: 'expenses' as const, filters });
  /** Pushed, so Back closes it; the filters stay, so closing shows the same list */
  const openForm = (next: ExpenseFormRoute) => router.push({ ...listRoute(), form: next });
  const openAdd = () => openForm({ mode: 'add' });
  const openEdit = (expense: Expense) => openForm({ mode: 'edit', expenseId: expense.id });

  let formDirty = $state(false);
  let discardOpen = $state(false);
  /** Set when the form closes on purpose (saved, discarded, nothing changed) */
  let leaving = false;

  /**
   * What the dialog shows. It follows the address, with one exception: Back with unsaved
   * changes. The address has already changed by then, so the form stays on screen, its
   * address is put back, and the person is asked. Nothing typed is lost to a stray Back.
   */
  let shownForm = $state(untrack(() => form));
  $effect.pre(() => {
    const next = form;
    untrack(() => {
      if (shownForm && !next && formDirty && !leaving) {
        openForm(shownForm);
        discardOpen = true;
        return;
      }
      leaving = false;
      shownForm = next;
    });
  });

  function leaveForm() {
    leaving = true;
    discardOpen = false;
    router.back(listRoute());
  }

  /** Escape, the close button, the backdrop and Cancel all come here */
  function requestCloseForm() {
    if (formDirty) discardOpen = true;
    else leaveForm();
  }

  const editing = $derived.by(() => {
    // A const keeps the narrowing inside the callback; a `let` could change before it runs
    const shown = shownForm;
    if (shown?.mode !== 'edit' || view.status !== 'ready') return undefined;
    return view.ledger.expenses.find(({ id }) => id === shown.expenseId);
  });

  // A link to an expense that was deleted (or never existed): close the form and say why
  $effect(() => {
    if (shownForm?.mode === 'edit' && view.status === 'ready' && !editing) {
      untrack(() => {
        leaving = true;
        router.replace(listRoute());
        toasts.show({ message: "That expense doesn't exist anymore." });
      });
    }
  });

  const money = (amount: Minor, currency = view.status === 'ready' ? view.group.currency : 'USD') =>
    formatMoney(amount, currency, prefs.numberFormat);

  async function saveExpense(expense: Expense) {
    const result = await store.saveExpense(expense);
    if (result.ok) {
      leaveForm();
      toasts.show({ message: `Saved: ${expense.description}, ${money(expense.amount, expense.currency)}`, detail: balanceNow() });
    }
    return result;
  }

  // ---- Deleting an expense: asked first, then Undo ---------------------------------------

  // Raw: a deep $state proxy can't go through structuredClone, which the repo uses on Undo
  let deletingExpense = $state.raw<Expense | null>(null);
  let deleteExpenseOpen = $state(false);

  function askDeleteExpense(expense: Expense) {
    deletingExpense = expense;
    deleteExpenseOpen = true;
  }

  async function confirmDeleteExpense() {
    const expense = deletingExpense;
    deleteExpenseOpen = false;
    if (!expense) return;
    const result = await store.deleteExpense(expense.id);
    // Its row has gone, and with it the button the dialog would give focus back to
    await tick();
    document.getElementById('timeline-heading')?.focus();
    if (!result.ok) {
      toasts.show({ message: "The expense couldn't be deleted. Check your connection and try again." });
      return;
    }
    toasts.show({
      message: `Deleted: ${expense.description}`,
      detail: balanceNow(),
      action: { label: 'Undo', run: () => void undoDelete(expense) },
      returnFocus: () => document.getElementById('timeline-heading'),
    });
  }

  /** The same expense again, with its id and date: it returns to its place in the timeline */
  async function undoDelete(expense: Expense) {
    const result = await store.saveExpense(expense);
    toasts.show(
      result.ok
        ? { message: `Restored: ${expense.description}`, detail: balanceNow() }
        : { message: "The expense couldn't be restored. Check your connection and try again." },
    );
  }

  // ---- Payments -------------------------------------------------------------------------

  let paymentOpen = $state(false);
  let paymentStart = $state<{ from: string; to: string; amount?: Minor }>({ from: '', to: '' });

  function openPayment(start: { from: string; to: string; amount?: Minor }) {
    paymentStart = start;
    paymentOpen = true;
  }

  /** Settle up starts from your own first payment, then anyone's, then from you to someone */
  function settleUp() {
    if (view.status !== 'ready') return;
    const selfId = store.self?.id ?? '';
    const first =
      store.simplified.find((debt) => debt.from === selfId || debt.to === selfId) ?? store.simplified[0];
    const other = view.group.members.find(({ id }) => id !== selfId)?.id ?? selfId;
    openPayment(first ? { from: first.from, to: first.to } : { from: selfId, to: other });
  }

  const suggestionsHeading = () => document.getElementById('suggestions-heading');
  const sentenceFor = ({ from, to, amount }: { from: string; to: string; amount: Minor }) =>
    view.status === 'ready'
      ? paidSentence(memberOf(view.group, from), memberOf(view.group, to), amount, view.group.currency, prefs.numberFormat)
      : '';
  const balanceNow = () =>
    view.status === 'ready'
      ? `Your balance in ${view.group.name}: ${spokenBalance(store.selfBalance.net, view.group.currency)}.`
      : '';

  async function save(input: PaymentInput, focusUndo: boolean) {
    const result = await store.addPayment(input);
    if (result.ok) {
      const settlement = result.value;
      toasts.show({
        message: `Recorded: ${sentenceFor(settlement)}`,
        detail: balanceNow(),
        action: { label: 'Undo', run: () => void undo(settlement) },
        // Record's row leaves the list, so focus goes to Undo instead of the body
        focusAction: focusUndo,
        returnFocus: suggestionsHeading,
      });
    } else if (result.error.kind === 'repo') {
      toasts.show({ message: "The payment couldn't be saved. Check your connection and try again." });
    }
    return result;
  }

  /** One tap: the full suggested amount, today */
  function record(debt: Debt) {
    void save({ from: debt.from, to: debt.to, amount: debt.amount, paidOn: today }, true);
  }

  async function savePartial(input: PaymentInput) {
    const result = await save(input, false);
    if (result.ok) paymentOpen = false;
    return result;
  }

  async function undo(settlement: Settlement) {
    const result = await store.removePayment(settlement.id);
    toasts.show(
      result.ok
        ? { message: `Undone: ${sentenceFor(settlement)}`, detail: balanceNow() }
        : { message: "The payment couldn't be undone. You can delete it from the list below." },
    );
  }

  // ---- Deleting a payment from the timeline ---------------------------------------------

  let deleting = $state<Settlement | null>(null);
  let deleteOpen = $state(false);

  function askDelete(settlement: Settlement) {
    deleting = settlement;
    deleteOpen = true;
  }

  async function confirmDelete() {
    const settlement = deleting;
    deleteOpen = false;
    if (!settlement) return;
    const result = await store.removePayment(settlement.id);
    // Its row has gone, and with it the button the dialog would give focus back to
    await tick();
    document.getElementById('timeline-heading')?.focus();
    toasts.show(
      result.ok
        ? { message: 'Payment deleted.', detail: balanceNow() }
        : { message: "The payment couldn't be deleted. Check your connection and try again." },
    );
  }
</script>

<svelte:head><title>{title} · Expense Splitter</title></svelte:head>

<main id="main" tabindex="-1" class="mx-auto w-full max-w-page px-4 pt-4 pb-16 md:px-6 lg:px-8 lg:pt-8">
  <nav aria-label="Breadcrumb" class="mb-2 text-sm text-text-tertiary">
    <ol class="flex flex-wrap items-center gap-1.5">
      <li><a href={toHash({ page: 'groups' })} class="underline-offset-2 hover:text-text-primary hover:underline">Groups</a></li>
      {#if view.status === 'ready'}
        <li aria-hidden="true">/</li>
        <li aria-current="page" class="text-text-secondary">{view.group.name}</li>
      {/if}
    </ol>
  </nav>

  <!--
    One heading for every view: a page change focuses it while the group is still loading,
    and the focus stays on it when the name arrives
  -->
  <!--
    Phones: title, description, stats, then Settle up. From md the button moves beside the
    title. The source order is the phone order, so the keyboard follows the reading order.
  -->
  <div class="grid gap-x-6 md:grid-cols-[minmax(0,1fr)_auto]">
    <h1 tabindex="-1" class="text-2xl font-extrabold tracking-tight">
      {#if view.status === 'loading'}
        <span class="sr-only">Loading group</span>
        <Skeleton class="h-10 w-64 max-w-full" />
      {:else}
        {title}
      {/if}
    </h1>
    {#if view.status === 'ready'}
      <GroupStats group={view.group} ledger={view.ledger} />
      <div class="mt-4 flex flex-wrap gap-2 justify-self-start md:col-start-2 md:row-start-1 md:mt-0">
        <!-- From lg the actions sit in the header; below it, Add expense sticks to the bottom -->
        <span class="hidden lg:contents">
          <Button variant="primary" onclick={openAdd} aria-haspopup="dialog">
            <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
            Add expense
          </Button>
        </span>
        <Button onclick={settleUp} aria-haspopup="dialog">
          <Handshake size={18} strokeWidth={1.75} aria-hidden="true" />
          Settle up
        </Button>
        <Button href={toHash({ page: 'groupSettings', groupId })} class="px-3">
          <Settings size={18} strokeWidth={1.75} aria-hidden="true" />
          <span class="sr-only">Group settings</span>
        </Button>
      </div>
    {/if}
  </div>

  {#if view.status === 'ready'}
    <GroupTabs groupId={view.group.id} current={tab} />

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
            currency={view.group.currency}
            settled={store.settled}
            groupName={view.group.name}
          />
        </div>
        <div class="wide:[grid-area:suggestions]">
          <Suggestions
            group={view.group}
            ledger={view.ledger}
            simplified={store.simplified}
            direct={store.direct}
            settled={store.settled}
          >
            {#snippet actions(debt)}
              {const sentence = $derived(sentenceFor(debt))}
              <span class="flex gap-2">
                <Button
                  onclick={() => openPayment({ ...debt })}
                  aria-haspopup="dialog"
                  aria-label="Other amount: {sentence.replace(/ \S+$/, '')}"
                  class="px-3"
                >
                  Other amount
                </Button>
                <Button onclick={() => record(debt)} aria-label="Record: {sentence}" class="px-3">
                  <Handshake size={16} strokeWidth={1.75} aria-hidden="true" />
                  Record
                </Button>
              </span>
            {/snippet}
          </Suggestions>
        </div>
        <div class="min-w-0 space-y-4 wide:[grid-area:timeline]">
          <Filters group={view.group} ledger={view.ledger} {filters} {result} onchange={setFilters} />
          <!-- New filters start the list again from its first page -->
          {#key JSON.stringify(filters)}
            <Timeline
              group={view.group}
              entries={toTimeline(filtered ?? view.ledger)}
              {today}
              ondeletepayment={askDelete}
              oneditexpense={openEdit}
              ondeleteexpense={askDeleteExpense}
              onclearfilters={hasFilters(filters) ? () => setFilters(NO_FILTERS) : undefined}
            />
          {/key}
        </div>
        <div class="self-start wide:[grid-area:members]">
          <MemberBalances group={view.group} balances={store.balances} />
        </div>
      </div>
    {:else}
      <p class="py-10 text-center text-text-secondary">
        {tab === 'insights' ? 'Charts and reports' : 'The activity log'} for this group will appear here.
      </p>
    {/if}

    <Dialog
      open={shownForm !== undefined && (shownForm.mode === 'add' || editing !== undefined)}
      title={shownForm?.mode === 'edit' ? 'Edit expense' : 'Add an expense'}
      size="large"
      flush
      onrequestclose={requestCloseForm}
    >
      <!-- A new form for each expense: nothing typed for one can show up in another -->
      {#key shownForm?.mode === 'edit' ? shownForm.expenseId : 'add'}
        <ExpenseForm
          group={view.group}
          {today}
          expense={editing}
          onsave={saveExpense}
          oncancel={requestCloseForm}
          bind:dirty={formDirty}
        />
      {/key}
    </Dialog>

    <Dialog bind:open={discardOpen} title="Discard your changes?" size="small">
      <p class="text-text-secondary">What you typed in this expense will be lost.</p>
      <div class="mt-6 flex justify-end gap-3">
        <!-- svelte-ignore a11y_autofocus: the safe choice gets focus in a destructive confirmation -->
        <Button onclick={() => (discardOpen = false)} autofocus>Keep editing</Button>
        <Button variant="danger" onclick={leaveForm}>Discard</Button>
      </div>
    </Dialog>

    <Dialog bind:open={deleteExpenseOpen} title="Delete this expense?" size="small">
      {#if deletingExpense}
        <p class="text-text-secondary">
          {deletingExpense.description}, {money(deletingExpense.amount, deletingExpense.currency)}, paid by
          {memberOf(view.group, deletingExpense.paidBy).name} on {formatDay(deletingExpense.spentOn)}. Balances will
          change as if it never happened.
        </p>
        <div class="mt-6 flex justify-end gap-3">
          <!-- svelte-ignore a11y_autofocus: the safe choice gets focus in a destructive confirmation -->
          <Button onclick={() => (deleteExpenseOpen = false)} autofocus>Cancel</Button>
          <Button variant="danger" onclick={confirmDeleteExpense}>Delete expense</Button>
        </div>
      {/if}
    </Dialog>

    <!-- Phones and tablets: always in reach of the thumb. The footer and toasts make room for it. -->
    <div
      data-sticky-bar
      class="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-secondary px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <Button variant="primary" class="w-full" onclick={openAdd} aria-haspopup="dialog">
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
        Add expense
      </Button>
    </div>

    <Dialog bind:open={paymentOpen} title="Record a payment">
      <PaymentForm
        group={view.group}
        balances={store.balances}
        direct={store.direct}
        initial={paymentStart}
        {today}
        onsave={savePartial}
        oncancel={() => (paymentOpen = false)}
      />
    </Dialog>

    <Dialog bind:open={deleteOpen} title="Delete this payment?" size="small">
      {#if deleting}
        <p class="text-text-secondary">
          {sentenceFor(deleting)} on {formatDay(deleting.paidOn)}. Balances will change as if it never happened.
        </p>
        <div class="mt-6 flex justify-end gap-3">
          <!-- svelte-ignore a11y_autofocus: the safe choice gets focus in a destructive confirmation -->
          <Button onclick={() => (deleteOpen = false)} autofocus>Cancel</Button>
          <Button variant="danger" onclick={confirmDelete}>Delete payment</Button>
        </div>
      {/if}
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
    <Skeleton class="mt-3 h-5 w-80 max-w-full" />
    <Skeleton class="mt-6 h-11 w-72 max-w-full" />
  {/if}
</main>
