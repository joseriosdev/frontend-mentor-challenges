<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    title: string;
    /** A short dialog (a confirmation) stays centered on phones too */
    size?: 'sheet' | 'small';
    children: Snippet;
  }
  let { open = $bindable(), title, size = 'sheet', children }: Props = $props();

  let dialog = $state<HTMLDialogElement>();
  const titleId = $props.id();

  // The state drives the element: showModal() traps focus, makes the page inert and closes on
  // Escape. Closing returns focus to the button that opened it, done by the browser.
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: the backdrop click is a mouse shortcut; Escape is the keyboard way out -->
<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  onclose={() => (open = false)}
  onclick={(event) => event.target === dialog && dialog.close()}
  class={[
    'border-border bg-surface p-0 text-text-primary shadow-lg backdrop:bg-[rgb(0_0_0/0.55)]',
    size === 'sheet'
      ? 'm-0 h-dvh max-h-none w-full max-w-none md:m-auto md:h-auto md:max-h-[calc(100dvh-4rem)] md:max-w-md md:rounded-xl md:border'
      : 'm-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border',
  ]}
>
  {#if open}
    <div class="flex h-full flex-col">
      <div class="flex items-center justify-between gap-3 border-b border-border-subtle py-2 pr-2 pl-5">
        <h2 id={titleId} class="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          class="grid size-11 place-items-center rounded-md text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
          onclick={() => dialog?.close()}
        >
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
          <span class="sr-only">Close</span>
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto p-5">
        {@render children()}
      </div>
    </div>
  {/if}
</dialog>
