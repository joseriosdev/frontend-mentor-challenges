<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';

  type Props = {
    /** Accessible name of the '…' button: 'Options for Entertainment'. */
    label: string;
    items: readonly { label: string; onselect: () => void; destructive?: boolean }[];
  };
  let { label, items }: Props = $props();

  const id = $props.id();
  let root: HTMLElement;
  let button: HTMLButtonElement;
  let menu = $state<HTMLElement>();
  let open = $state(false);

  // Unlike Select, a menu moves the real focus from item to item
  function focusItem(index: number) {
    const elements = menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [];
    elements[(index + elements.length) % elements.length]?.focus();
  }

  async function openMenu(index: number) {
    open = true;
    await tick();
    focusItem(index);
  }

  function select(onselect: () => void) {
    open = false;
    button.focus(); // before the action: a modal gives the focus back to what had it
    onselect();
  }

  function onbuttonkeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    void openMenu(event.key === 'ArrowDown' ? 0 : -1);
  }

  function onitemkeydown(event: KeyboardEvent, index: number) {
    switch (event.key) {
      case 'ArrowDown':
        focusItem(index + 1);
        break;
      case 'ArrowUp':
        focusItem(index - 1);
        break;
      case 'Home':
        focusItem(0);
        break;
      case 'End':
        focusItem(-1);
        break;
      case 'Escape':
        open = false;
        button.focus();
        break;
      case 'Tab':
        // Moves on from the button, as if the menu had never been open
        open = false;
        button.focus();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  function onpointerdown(event: PointerEvent) {
    if (open && !root.contains(event.target as Node)) open = false;
  }
</script>

<svelte:document {onpointerdown} />

<div bind:this={root} class="relative">
  <button
    bind:this={button}
    type="button"
    aria-label={label}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? id : undefined}
    onclick={() => (open ? (open = false) : void openMenu(0))}
    onkeydown={onbuttonkeydown}
    class="flex size-11 items-center justify-center rounded-lg text-grey-300 hover:text-grey-900 aria-expanded:text-grey-900 motion-safe:transition-colors"
  >
    <Icon name="ellipsis" />
  </button>

  {#if open}
    <div
      bind:this={menu}
      {id}
      role="menu"
      aria-label={label}
      class="absolute top-full right-3 z-20 rounded-lg bg-white px-5 shadow-dropdown forced-colors:border"
    >
      {#each items as item, index (item.label)}
        <button
          type="button"
          role="menuitem"
          tabindex="-1"
          onclick={() => select(item.onselect)}
          onkeydown={(event) => onitemkeydown(event, index)}
          class={[
            'block w-full border-grey-100 py-3 text-left whitespace-nowrap not-last:border-b hover:underline',
            item.destructive && 'text-red',
          ]}
        >
          {item.label}
        </button>
      {/each}
    </div>
  {/if}
</div>
