<script lang="ts">
  import Pencil from '@lucide/svelte/icons/pencil';
  import UserMinus from '@lucide/svelte/icons/user-minus';
  import { tick } from 'svelte';
  import {
    activeMembers,
    checkEmail,
    checkMemberName,
    memberRemoval,
    nextMemberColor,
    removalErrorText,
    textErrorText,
  } from '../../lib/domain/groups';
  import type { Group, Ledger, Member } from '../../lib/domain/types';
  import { prefs } from '../../lib/stores/prefs.svelte';
  import Avatar from '../ui/Avatar.svelte';
  import Button from '../ui/Button.svelte';

  interface Props {
    group: Group;
    ledger: Ledger;
    /** Resolve to an error message, or null when it worked */
    onsave: (member: Member) => Promise<string | null>;
    onremove: (member: Member) => Promise<string | null>;
  }
  let { group, ledger, onsave, onremove }: Props = $props();

  const id = $props.id();
  const members = $derived(activeMembers(group));
  const past = $derived(group.members.filter(({ removedAt }) => removedAt));

  /** Why a member can't be removed, written next to the button so it is never a mystery */
  const blocked = (member: Member): string | null => {
    const removal = memberRemoval(member.id, group, ledger);
    return removal.ok ? null : removalErrorText(removal.error, member, group.currency, prefs.numberFormat);
  };

  // ---- One form for adding and for editing ------------------------------------------------

  /** null: adding a new member; an id: editing that one */
  let editingId = $state<string | null>(null);
  let name = $state('');
  let email = $state('');
  let submitted = $state(false);
  let saving = $state(false);
  let message = $state<string | null>(null);

  const nameCheck = $derived(checkMemberName(name, group.members, editingId ?? undefined));
  const emailCheck = $derived(checkEmail(email));
  const nameError = $derived(submitted && !nameCheck.ok ? textErrorText(nameCheck.error, 'name') : null);
  const emailError = $derived(submitted && !emailCheck.ok ? textErrorText(emailCheck.error, 'name') : null);

  let nameInput = $state<HTMLInputElement>();
  let heading = $state<HTMLElement>();

  async function startEdit(member: Member) {
    editingId = member.id;
    name = member.name;
    email = member.email ?? '';
    submitted = false;
    message = null;
    await tick();
    nameInput?.focus();
  }

  function reset() {
    editingId = null;
    name = '';
    email = '';
    submitted = false;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    submitted = true;
    message = null;
    if (!nameCheck.ok || !emailCheck.ok) return nameInput?.focus();

    const existing = group.members.find((member) => member.id === editingId);
    const member: Member = {
      ...(existing ?? { id: crypto.randomUUID(), color: nextMemberColor(group.members), isSelf: false }),
      name: nameCheck.value,
    };
    if (emailCheck.value) member.email = emailCheck.value;
    else delete member.email;

    saving = true;
    message = await onsave(member);
    saving = false;
    if (message === null) {
      reset();
      await tick();
      nameInput?.focus();
    }
  }

  async function remove(member: Member) {
    if (blocked(member)) return;
    message = await onremove(member);
    // Its row has gone: focus goes to the list's heading instead of the page
    await tick();
    heading?.focus();
  }

  const field = 'mt-1 block min-h-11 w-full rounded-md border border-border bg-bg-primary px-3 text-base aria-invalid:border-error';
  const small = 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold';
</script>

<section aria-labelledby="{id}-heading" class="rounded-lg border border-border bg-surface">
  <h2 bind:this={heading} id="{id}-heading" tabindex="-1" class="border-b border-border-subtle px-4 py-3 text-lg font-semibold md:px-6">
    Members
  </h2>

  <ul class="divide-y divide-border-subtle">
    {#each members as member (member.id)}
      {const reason = $derived(blocked(member))}
      <li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 md:px-6">
        <Avatar {member} />
        <span class="min-w-0 flex-1">
          <span class="block">{member.name}{member.isSelf ? ' (you)' : ''}</span>
          {#if member.email}<span class="block text-sm break-all text-text-tertiary">{member.email}</span>{/if}
        </span>
        <span class="flex">
          <button type="button" class="{small} text-accent hover:bg-bg-tertiary" onclick={() => startEdit(member)}>
            <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
            Edit<span class="sr-only"> {member.name}</span>
          </button>
          {#if !member.isSelf}
            <!--
              aria-disabled, not disabled: the button stays focusable, so keyboard and screen
              reader users reach it and hear the reason it is blocked
            -->
            <button
              type="button"
              aria-disabled={reason ? 'true' : undefined}
              aria-describedby={reason ? `${id}-${member.id}-reason` : undefined}
              class="{small} text-error hover:bg-owe-subtle aria-disabled:cursor-not-allowed aria-disabled:text-text-tertiary aria-disabled:hover:bg-transparent"
              onclick={() => remove(member)}
            >
              <UserMinus size={16} strokeWidth={1.75} aria-hidden="true" />
              Remove<span class="sr-only"> {member.name}</span>
            </button>
          {/if}
        </span>
        {#if reason && !member.isSelf}
          <p id="{id}-{member.id}-reason" class="w-full text-sm text-text-tertiary md:pl-10">{reason}</p>
        {/if}
      </li>
    {/each}
  </ul>

  {#if past.length > 0}
    <p class="border-t border-border-subtle px-4 py-3 text-sm text-text-tertiary md:px-6">
      Past members, kept in old expenses: {past.map(({ name: n }) => n).join(', ')}.
    </p>
  {/if}

  <form novalidate onsubmit={submit} class="space-y-3 border-t border-border-subtle px-4 py-4 md:px-6">
    <h3 class="font-semibold">{editingId ? `Edit ${group.members.find((m) => m.id === editingId)?.name}` : 'Add a member'}</h3>
    {#if message}<p role="alert" class="text-sm text-error">{message}</p>{/if}
    <div class="grid gap-3 md:grid-cols-2">
      <div>
        <label for="{id}-name" class="block text-sm font-medium">Name</label>
        <input
          bind:this={nameInput}
          bind:value={name}
          id="{id}-name"
          type="text"
          autocomplete="off"
          aria-invalid={nameError ? 'true' : undefined}
          aria-describedby={nameError ? `${id}-name-error` : undefined}
          class={field}
        />
        {#if nameError}<p id="{id}-name-error" class="mt-1 text-sm text-error">{nameError}</p>{/if}
      </div>
      <div>
        <label for="{id}-email" class="block text-sm font-medium">Email <span class="font-normal text-text-tertiary">(optional)</span></label>
        <input
          bind:value={email}
          id="{id}-email"
          type="email"
          autocomplete="off"
          aria-invalid={emailError ? 'true' : undefined}
          aria-describedby={emailError ? `${id}-email-error` : undefined}
          class={field}
        />
        {#if emailError}<p id="{id}-email-error" class="mt-1 text-sm text-error">{emailError}</p>{/if}
      </div>
    </div>
    <div class="flex justify-end gap-3">
      {#if editingId}<Button onclick={reset}>Cancel</Button>{/if}
      <Button type="submit" variant="primary" aria-disabled={saving}>{editingId ? 'Save member' : 'Add member'}</Button>
    </div>
  </form>
</section>
