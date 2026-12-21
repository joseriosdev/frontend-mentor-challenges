<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import { toasts } from '../../lib/stores/toasts.svelte';

  let hovered = false;
  let focused = false;

  function enter(kind: 'hover' | 'focus') {
    if (kind === 'hover') hovered = true;
    else focused = true;
    toasts.pause();
  }

  // The timer only runs again when neither the pointer nor the focus is on the toast
  function leave(kind: 'hover' | 'focus', event?: FocusEvent) {
    const box = event?.currentTarget as HTMLElement | undefined;
    if (kind === 'focus' && box?.contains(event?.relatedTarget as Node | null)) return;
    if (kind === 'hover') hovered = false;
    else focused = false;
    if (!hovered && !focused) toasts.resume();
  }

  function act() {
    const run = toasts.current?.action?.run;
    // Closed first, so a toast the action opens (such as "Undone") isn't closed with it
    toasts.dismiss();
    run?.();
  }
</script>

<!--
  The live region is always on the page, so screen readers already watch it when a message
  arrives. Polite: it waits until the reader finishes what it is saying.
-->
<div role="status" class="pointer-events-none fixed inset-x-4 bottom-4 z-40 max-lg:[body:has([data-sticky-bar])_&]:bottom-24 flex justify-center md:inset-x-auto md:right-6 md:bottom-6">
  {#if toasts.current}
    {const toast = $derived(toasts.current)}
    {#key toast.id}
      <div
        data-toast
        role="group"
        aria-label="Notification"
        class="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg border border-border bg-surface py-2 pr-2 pl-4 text-sm shadow-lg md:w-auto"
        onmouseenter={() => enter('hover')}
        onmouseleave={() => leave('hover')}
        onfocusin={() => enter('focus')}
        onfocusout={(event) => leave('focus', event)}
        {@attach () => {
          // A removed toast never fires mouseleave or focusout: each new one starts clean
          hovered = false;
          focused = false;
        }}
      >
        <p class="min-w-0 flex-1 py-1.5">
          {toast.message}{#if toast.detail}<span class="sr-only"> {toast.detail}</span>{/if}
        </p>
        {#if toast.action}
          <button
            type="button"
            class="min-h-11 shrink-0 rounded-md px-3 font-semibold text-accent hover:bg-bg-tertiary hover:text-accent-hover"
            onclick={act}
            {@attach (node) => {
              if (toast.focusAction) node.focus();
            }}
          >
            {toast.action.label}
          </button>
        {/if}
        <button
          type="button"
          class="grid size-11 shrink-0 place-items-center rounded-md text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
          onclick={() => toasts.dismiss()}
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
          <span class="sr-only">Dismiss</span>
        </button>
      </div>
    {/key}
  {/if}
</div>
