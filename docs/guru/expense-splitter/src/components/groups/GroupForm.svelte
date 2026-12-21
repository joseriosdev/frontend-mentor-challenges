<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import X from '@lucide/svelte/icons/x';
  import { tick } from 'svelte';
  import { checkEmail, checkGroupName, checkMemberName, DESCRIPTION_MAX, nextMemberColor, textErrorText } from '../../lib/domain/groups';
  import { CURRENCIES, type Currency, type Group, type Member } from '../../lib/domain/types';
  import Button from '../ui/Button.svelte';

  interface Props {
    /** Resolves to an error message, or null when the group was created */
    oncreate: (group: Group) => Promise<string | null>;
    oncancel: () => void;
  }
  let { oncreate, oncancel }: Props = $props();

  const id = $props.id();
  const currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });

  interface Row {
    key: string;
    name: string;
    email: string;
    isSelf: boolean;
  }
  const row = (isSelf = false): Row => ({ key: crypto.randomUUID(), name: isSelf ? 'You' : '', email: '', isSelf });

  let name = $state('');
  let description = $state('');
  let currency = $state<Currency>('USD');
  // "You" is already in the list: every group has its owner as a member
  let rows = $state<Row[]>([row(true), row()]);
  let submitted = $state(false);
  let saving = $state(false);
  let saveError = $state<string | null>(null);

  // A row with nothing typed is ignored, so an extra empty line never blocks saving
  const filled = $derived(rows.filter((r) => r.isSelf || r.name.trim() !== '' || r.email.trim() !== ''));
  /** The members as they will be saved, to check names against each other */
  const asMembers = $derived(
    filled.map((r): Member => ({ id: r.key, name: r.name, color: '', isSelf: r.isSelf })),
  );

  const nameError = $derived.by(() => {
    const checked = checkGroupName(name);
    return checked.ok ? null : textErrorText(checked.error, 'group name');
  });
  const descriptionError = $derived(description.trim().length > DESCRIPTION_MAX ? `Keep it under ${DESCRIPTION_MAX} characters.` : null);
  const rowErrors = $derived(
    new Map(
      filled.map((r) => {
        const checkedName = checkMemberName(r.name, asMembers, r.key);
        const checkedEmail = checkEmail(r.email);
        return [
          r.key,
          {
            name: checkedName.ok ? null : textErrorText(checkedName.error, 'name'),
            email: checkedEmail.ok ? null : textErrorText(checkedEmail.error, 'name'),
          },
        ];
      }),
    ),
  );
  const firstRowError = $derived(filled.find((r) => rowErrors.get(r.key)?.name || rowErrors.get(r.key)?.email));

  let list = $state<HTMLUListElement>();

  async function addRow() {
    rows.push(row());
    await tick();
    list?.querySelector<HTMLInputElement>('li:last-child input')?.focus();
  }

  /** Focus goes to the row that takes its place, so it never falls to the page */
  async function removeRow(index: number) {
    rows.splice(index, 1);
    await tick();
    const inputs = list?.querySelectorAll<HTMLInputElement>('li input[data-name]');
    inputs?.[Math.min(index, inputs.length - 1)]?.focus();
  }

  let form = $state<HTMLFormElement>();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    submitted = true;
    saveError = null;
    if (nameError || descriptionError || firstRowError) {
      // The first field marked as wrong, in the order of the form
      await tick();
      return form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }

    // Colors are given in order, each one the next nobody has yet
    const members: Member[] = [];
    for (const r of filled) {
      const email = r.email.trim();
      members.push({
        id: crypto.randomUUID(),
        name: r.name.trim(),
        ...(email && { email }),
        color: nextMemberColor(members),
        isSelf: r.isSelf,
      });
    }

    saving = true;
    saveError = await oncreate({
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      currency,
      createdAt: new Date().toISOString(),
      members,
      categories: [],
    });
    saving = false;
  }

  const label = 'block text-sm font-medium';
  const field = 'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base aria-invalid:border-error';
  const error = 'mt-1 text-sm text-error';
</script>

<form bind:this={form} novalidate onsubmit={submit} class="space-y-6">
  {#if saveError}
    <p role="alert" class="rounded-md border border-error/40 bg-owe-subtle px-3 py-2 text-sm text-error">{saveError}</p>
  {/if}

  <div>
    <label for="{id}-name" class={label}>Group name</label>
    <!-- svelte-ignore a11y_autofocus: the page exists to fill in this form -->
    <input
      bind:value={name}
      id="{id}-name"
      type="text"
      autocomplete="off"
      autofocus
      placeholder="Trip to Lisbon, Flat 3B…"
      aria-invalid={submitted && nameError ? 'true' : undefined}
      aria-describedby={submitted && nameError ? `${id}-name-error` : undefined}
      class={field}
    />
    {#if submitted && nameError}<p id="{id}-name-error" class={error}>{nameError}</p>{/if}
  </div>

  <div>
    <label for="{id}-description" class={label}>Description <span class="font-normal text-text-tertiary">(optional)</span></label>
    <textarea
      bind:value={description}
      id="{id}-description"
      rows="2"
      aria-invalid={descriptionError ? 'true' : undefined}
      aria-describedby={descriptionError ? `${id}-description-error` : undefined}
      class="{field} py-2"
    ></textarea>
    {#if descriptionError}<p id="{id}-description-error" class={error}>{descriptionError}</p>{/if}
  </div>

  <div>
    <label for="{id}-currency" class={label}>Currency</label>
    <select bind:value={currency} id="{id}-currency" aria-describedby="{id}-currency-hint" class={field}>
      {#each CURRENCIES as code (code)}
        <option value={code}>{code} · {currencyNames.of(code)}</option>
      {/each}
    </select>
    <p id="{id}-currency-hint" class="mt-1 text-sm text-text-tertiary">Balances are kept in it. Expenses can still be in any currency.</p>
  </div>

  <fieldset>
    <legend class="text-sm font-medium">Members</legend>
    <p class="text-sm text-text-tertiary">A name for each person. The email is only for your own reference.</p>
    <ul bind:this={list} class="mt-3 space-y-3">
      {#each rows as r, index (r.key)}
        {const errors = $derived(submitted ? rowErrors.get(r.key) : undefined)}
        <li class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <div>
            <input
              bind:value={r.name}
              data-name
              type="text"
              autocomplete="off"
              aria-label={r.isSelf ? 'Your name' : `Member ${index + 1}: name`}
              placeholder={r.isSelf ? 'Your name' : 'Name'}
              aria-invalid={errors?.name ? 'true' : undefined}
              aria-describedby={errors?.name ? `${id}-${r.key}-name` : undefined}
              class={field}
            />
            {#if errors?.name}<p id="{id}-{r.key}-name" class={error}>{errors.name}</p>{/if}
          </div>
          <div class="col-start-1 md:col-start-2 md:row-start-1">
            <input
              bind:value={r.email}
              type="email"
              autocomplete="off"
              aria-label={r.isSelf ? 'Your email (optional)' : `Member ${index + 1}: email (optional)`}
              placeholder="Email (optional)"
              aria-invalid={errors?.email ? 'true' : undefined}
              aria-describedby={errors?.email ? `${id}-${r.key}-email` : undefined}
              class={field}
            />
            {#if errors?.email}<p id="{id}-{r.key}-email" class={error}>{errors.email}</p>{/if}
          </div>
          <div class="col-start-2 row-start-1 md:col-start-3">
            {#if r.isSelf}
              <span class="mt-1 grid min-h-11 place-items-center px-2 font-mono text-xs text-text-tertiary">You</span>
            {:else}
              <button
                type="button"
                onclick={() => removeRow(index)}
                class="mt-1 grid size-11 place-items-center rounded-md text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
                <span class="sr-only">Remove {r.name.trim() || `member ${index + 1}`}</span>
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
    <Button class="mt-3" onclick={addRow}>
      <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
      Add a member
    </Button>
  </fieldset>

  <div class="flex justify-end gap-3 border-t border-border-subtle pt-5">
    <Button onclick={oncancel}>Cancel</Button>
    <Button type="submit" variant="primary" aria-disabled={saving}>Create group</Button>
  </div>
</form>
