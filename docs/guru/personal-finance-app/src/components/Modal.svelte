<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  type Props = {
    title: string;
    description?: string;
    /** Called once the dialog is closed, in any way. The parent then removes this component. */
    onclose: () => void;
    children: Snippet;
  };
  let { title, description, onclose, children }: Props = $props();

  const id = $props.id();
  let dialog: HTMLDialogElement;
  let pressedBackdrop = false;

  // showModal() keeps the focus inside, makes the page inert and closes on Escape
  onMount(() => {
    dialog.showModal();
    return lockPageScroll();
  });

  // Hiding the scrollbar makes the page wider, so padding takes its place and nothing jumps
  function lockPageScroll() {
    const { documentElement: html, body } = document;
    body.style.paddingRight = `${window.innerWidth - html.clientWidth}px`;
    html.style.overflow = 'hidden';
    return () => {
      body.style.paddingRight = '';
      html.style.overflow = '';
    };
  }

  /** Every way out ends here or in Escape, so the browser always gives the focus back. */
  export function close() {
    dialog.close();
  }

  // The press must start and end on the backdrop: dragging a text selection out of a field
  // must not close the form. The wrapper excludes the dialog's own scrollbar.
  function onmousedown(event: MouseEvent) {
    pressedBackdrop = event.button === 0 && event.target === event.currentTarget;
  }

  function onmouseup(event: MouseEvent) {
    if (pressedBackdrop && event.target === event.currentTarget) close();
    pressedBackdrop = false;
  }
</script>

<!--
  The dialog itself is a transparent, scrolling layer over the whole viewport. A dropdown can
  then reach past the white panel without being cut off.
-->
<dialog
  bind:this={dialog}
  {onclose}
  aria-labelledby={`${id}-title`}
  aria-describedby={description ? `${id}-description` : undefined}
  class="fixed inset-0 size-full max-h-none max-w-none overflow-y-auto bg-transparent text-grey-900 backdrop:bg-[hsl(0_0%_0%/0.5)]"
>
  <div role="presentation" {onmousedown} {onmouseup} class="flex min-h-full items-center justify-center p-5">
    <div class="flex w-full max-w-140 flex-col gap-5 rounded-xl bg-white p-5 md:p-8 forced-colors:border">
      <div class="flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} class="type-2 min-w-0 wrap-anywhere md:type-1">{title}</h2>
        <button
          type="button"
          aria-label="Close"
          onclick={close}
          class="flex size-8 shrink-0 items-center justify-center rounded-full text-grey-500 hover:text-grey-900 motion-safe:transition-colors"
        >
          <Icon name="close-modal" />
        </button>
      </div>
      {#if description}<p id={`${id}-description`} class="text-grey-500">{description}</p>{/if}
      {@render children()}
    </div>
  </div>
</dialog>
