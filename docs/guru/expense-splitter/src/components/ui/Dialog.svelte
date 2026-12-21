<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    title: string;
    /** A short dialog (a confirmation) stays centered on phones too; a large one is a wider sheet */
    size?: 'sheet' | 'large' | 'small';
    children: Snippet;
    /**
     * The content fills the body and scrolls itself: a long form keeps its save bar visible
     * under the fields that scroll, and the bar stays inside the <form>.
     */
    flush?: boolean;
    /**
     * When set, Escape, the close button and the backdrop only ask to close: the page decides,
     * for example by changing the address or by asking about unsaved changes first.
     */
    onrequestclose?: () => void;
  }
  let { open = $bindable(), title, size = 'sheet', children, flush = false, onrequestclose }: Props = $props();

  let dialog = $state<HTMLDialogElement>();
  const titleId = $props.id();

  // The state drives the element: showModal() traps focus, makes the page inert and closes on
  // Escape. Closing returns focus to the button that opened it, done by the browser.
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });

  function requestClose() {
    if (onrequestclose) onrequestclose();
    else dialog?.close();
  }

  /** Escape fires `cancel` first: preventing it keeps the dialog open while the page decides */
  function onCancel(event: Event) {
    if (!onrequestclose) return;
    event.preventDefault();
    onrequestclose();
  }

  /**
   * A browser may still close it: Chrome ignores preventDefault on a second Escape without a
   * click in between. If the page still wants it open, it opens again and the page is asked.
   */
  function onClose() {
    if (!onrequestclose) {
      open = false;
    } else if (open) {
      dialog?.showModal();
      onrequestclose();
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: the backdrop click is a mouse shortcut; Escape is the keyboard way out -->
<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  oncancel={onCancel}
  onclose={onClose}
  onclick={(event) => event.target === dialog && requestClose()}
  class={[
    'border-border bg-surface p-0 text-text-primary shadow-lg backdrop:bg-[rgb(0_0_0/0.55)]',
    size === 'small'
      ? 'm-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border'
      : // A modal dialog is fixed with inset 0: height auto would stretch it to the max-height,
      // fit-content sizes it to its content and margin auto centers it
      'm-0 h-dvh max-h-none w-full max-w-none md:m-auto md:h-fit md:max-h-[calc(100dvh-4rem)] md:rounded-xl md:border',
    size === 'sheet' && 'md:max-w-md',
    size === 'large' && 'md:max-w-xl',
  ]}
>
  {#if open}
    <div class="flex h-full flex-col md:max-h-[calc(100dvh-4rem)]">
      <div class="flex items-center justify-between gap-3 border-b border-border-subtle py-2 pr-2 pl-5">
        <h2 id={titleId} class="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          class="grid size-11 place-items-center rounded-md text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
          onclick={requestClose}
        >
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
          <span class="sr-only">Close</span>
        </button>
      </div>
      <div class={['min-h-0 flex-1', flush ? 'flex flex-col' : 'overflow-y-auto p-5']}>
        {@render children()}
      </div>
    </div>
  {/if}
</dialog>
