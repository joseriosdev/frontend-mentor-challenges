<script lang="ts">
  import Pencil from '@lucide/svelte/icons/pencil';
  import Tag from '@lucide/svelte/icons/tag';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { tick } from 'svelte';
  import { CATEGORY_TONES, TONE_NAMES, toneColor } from '../../lib/categories';
  import { checkCategoryName, textErrorText } from '../../lib/domain/groups';
  import type { CustomCategory, Group, Ledger } from '../../lib/domain/types';
  import Button from '../ui/Button.svelte';
  import Dialog from '../ui/Dialog.svelte';

  interface Props {
    group: Group;
    ledger: Ledger;
    /** Resolve to an error message, or null when it worked */
    onsave: (category: CustomCategory) => Promise<string | null>;
    ondelete: (category: CustomCategory) => Promise<string | null>;
  }
  let { group, ledger, onsave, ondelete }: Props = $props();

  const id = $props.id();
  const used = (category: CustomCategory) =>
    ledger.expenses.filter((expense) => expense.category.kind === 'custom' && expense.category.id === category.id).length;

  let editingId = $state<string | null>(null);
  let name = $state('');
  let tone = $state<string>(CATEGORY_TONES[0]);
  let submitted = $state(false);
  let saving = $state(false);
  let message = $state<string | null>(null);

  const check = $derived(checkCategoryName(name, group.categories, editingId ?? undefined));
  const nameError = $derived(submitted && !check.ok ? textErrorText(check.error, 'category') : null);

  let nameInput = $state<HTMLInputElement>();
  let heading = $state<HTMLElement>();

  async function startEdit(category: CustomCategory) {
    editingId = category.id;
    name = category.name;
    tone = category.color;
    submitted = false;
    await tick();
    nameInput?.focus();
  }

  function reset() {
    editingId = null;
    name = '';
    tone = CATEGORY_TONES[0];
    submitted = false;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    submitted = true;
    message = null;
    if (!check.ok) return nameInput?.focus();
    saving = true;
    message = await onsave({ id: editingId ?? crypto.randomUUID(), name: check.value, color: tone });
    saving = false;
    if (message === null) reset();
  }

  // Raw: the category is only replaced, never changed in place
  let deleting = $state.raw<CustomCategory | null>(null);
  let deleteOpen = $state(false);

  async function confirmDelete() {
    const category = deleting;
    deleteOpen = false;
    if (!category) return;
    message = await ondelete(category);
    await tick();
    heading?.focus();
  }

  const small = 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold';
</script>

<section aria-labelledby="{id}-heading" class="rounded-lg border border-border bg-surface">
  <div class="border-b border-border-subtle px-4 py-3 md:px-6">
    <h2 bind:this={heading} id="{id}-heading" tabindex="-1" class="text-lg font-semibold">Custom categories</h2>
    <p class="text-sm text-text-tertiary">Added to the nine usual ones, in the expense form and in the filters.</p>
  </div>

  {#if group.categories.length === 0}
    <p class="px-4 py-4 text-sm text-text-secondary md:px-6">None yet.</p>
  {:else}
    <ul class="divide-y divide-border-subtle">
      {#each group.categories as category (category.id)}
        {const count = $derived(used(category))}
        <li class="flex flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <span class="grid size-9 place-items-center rounded-md bg-bg-tertiary" style:color={toneColor(category.color)}>
            <Tag size={16} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span class="min-w-0 flex-1">
            {category.name}
            <span class="block font-mono text-xs text-text-tertiary">{count} {count === 1 ? 'expense' : 'expenses'}</span>
          </span>
          <span class="flex">
            <button type="button" class="{small} text-accent hover:bg-bg-tertiary" onclick={() => startEdit(category)}>
              <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
              Edit<span class="sr-only"> {category.name}</span>
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              class="{small} text-error hover:bg-owe-subtle"
              onclick={() => {
                deleting = category;
                deleteOpen = true;
              }}
            >
              <Trash size={16} strokeWidth={1.75} aria-hidden="true" />
              Delete<span class="sr-only"> {category.name}</span>
            </button>
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  <form novalidate onsubmit={submit} class="space-y-3 border-t border-border-subtle px-4 py-4 md:px-6">
    <h3 class="font-semibold">{editingId ? 'Edit category' : 'Add a category'}</h3>
    {#if message}<p role="alert" class="text-sm text-error">{message}</p>{/if}
    <div>
      <label for="{id}-name" class="block text-sm font-medium">Name</label>
      <input
        bind:this={nameInput}
        bind:value={name}
        id="{id}-name"
        type="text"
        autocomplete="off"
        placeholder="Gifts, Pets, Fuel…"
        aria-invalid={nameError ? 'true' : undefined}
        aria-describedby={nameError ? `${id}-name-error` : undefined}
        class="mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base aria-invalid:border-error"
      />
      {#if nameError}<p id="{id}-name-error" class="mt-1 text-sm text-error">{nameError}</p>{/if}
    </div>
    <fieldset>
      <legend class="text-sm font-medium">Color</legend>
      <div class="mt-1 flex flex-wrap gap-1">
        {#each CATEGORY_TONES as value (value)}
          <label
            class="grid size-11 cursor-pointer place-items-center rounded-md has-checked:bg-bg-tertiary has-checked:ring-2 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-focus"
          >
            <input type="radio" class="sr-only" name="{id}-tone" {value} bind:group={tone} />
            <span aria-hidden="true" class="size-6 rounded-full forced-colors:border" style:background-color={toneColor(value)}></span>
            <span class="sr-only">{TONE_NAMES[value]}</span>
          </label>
        {/each}
      </div>
    </fieldset>
    <div class="flex justify-end gap-3">
      {#if editingId}<Button onclick={reset}>Cancel</Button>{/if}
      <Button type="submit" variant="primary" aria-disabled={saving}>{editingId ? 'Save category' : 'Add category'}</Button>
    </div>
  </form>
</section>

<Dialog bind:open={deleteOpen} title="Delete this category?" size="small">
  {#if deleting}
    {const count = $derived(used(deleting))}
    <p class="text-text-secondary">
      {deleting.name} will be removed.
      {count === 0 ? 'No expense uses it.' : `Its ${count} ${count === 1 ? 'expense moves' : 'expenses move'} to Other.`}
    </p>
    <div class="mt-6 flex justify-end gap-3">
      <!-- svelte-ignore a11y_autofocus: the safe choice gets focus in a destructive confirmation -->
      <Button onclick={() => (deleteOpen = false)} autofocus>Cancel</Button>
      <Button variant="danger" onclick={confirmDelete}>Delete category</Button>
    </div>
  {/if}
</Dialog>
