<script lang="ts" generics="T extends string | null">
  import { nextEnabledIndex, typeahead } from '../lib/listbox';
  import Icon, { type IconName } from './Icon.svelte';

  type Props = {
    label: string;
    options: readonly { value: T; label: string; disabled?: boolean }[];
    value: T;
    onchange: (value: T) => void;
    /** Below md the trigger shows only this icon. */
    icon: IconName;
  };
  let { label, options, value, onchange, icon }: Props = $props();

  // ARIA select-only combobox: focus stays on the button, and
  // aria-activedescendant says which option is highlighted.
  const id = $props.id();
  const optionId = (index: number) => `${id}-option-${index}`;

  let button: HTMLButtonElement;
  let open = $state(false);
  let active = $state(0);
  let usingKeyboard = $state(false);

  let typed = '';
  let typedTimer: ReturnType<typeof setTimeout> | undefined;

  const selected = $derived(options.findIndex((option) => option.value === value));

  $effect(() => {
    if (open) document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
  });

  function openList() {
    active = selected === -1 ? nextEnabledIndex(options, -1, 1) : selected;
    open = true;
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    open = false;
    if (option.value !== value) onchange(option.value);
  }

  function toggle() {
    usingKeyboard = false;
    button.focus(); // Safari doesn't focus a clicked button, and onblur closes the list
    if (open) open = false;
    else openList();
  }

  function type(letter: string) {
    clearTimeout(typedTimer);
    typedTimer = setTimeout(() => (typed = ''), 500);
    typed += letter;
    if (!open) openList();
    active = typeahead(options, typed, active);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    usingKeyboard = true;

    // Any other key ends the word being typed
    if (event.key.length !== 1 || event.key === ' ') typed = '';

    // Tab selects and still moves on, so its default is kept
    if (event.key === 'Tab') {
      if (open) choose(active);
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!open) openList();
        else active = nextEnabledIndex(options, active, event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Home':
      case 'End':
        if (!open) openList();
        active =
          event.key === 'Home'
            ? nextEnabledIndex(options, -1, 1)
            : nextEnabledIndex(options, options.length, -1);
        break;
      case 'Enter':
      case ' ':
        if (open) choose(active);
        else openList();
        break;
      case 'Escape':
        if (!open) return; // a closed Select leaves Escape to a surrounding dialog
        open = false;
        break;
      default:
        if (event.key.length !== 1) return;
        type(event.key);
    }
    event.preventDefault();
  }

  // Firefox clicks a button when Space is released, which would toggle the list again
  function onkeyup(event: KeyboardEvent) {
    if (event.key === ' ') event.preventDefault();
  }
</script>

<div class="relative flex items-center gap-2">
  <span id={`${id}-label`} class="hidden text-grey-500 md:inline">{label}</span>

  <button
    bind:this={button}
    type="button"
    role="combobox"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={open ? `${id}-list` : undefined}
    aria-activedescendant={open ? optionId(active) : undefined}
    aria-labelledby={`${id}-label`}
    onclick={toggle}
    onblur={() => (open = false)}
    {onkeydown}
    {onkeyup}
    class={[
      'flex h-11.25 w-11 items-center justify-center gap-4 rounded-lg whitespace-nowrap md:w-auto md:border md:px-5',
      'hover:border-grey-900 focus:border-grey-900 motion-safe:transition-colors',
      open ? 'border-grey-900' : 'border-beige-500',
    ]}
  >
    <Icon name={icon} class="md:hidden" />
    <span class="sr-only md:not-sr-only">{options[selected]?.label}</span>
    <Icon name="caret-down" class={['max-md:hidden', open && 'rotate-180']} />
  </button>

  {#if open}
    <!-- Pressing the mouse here must not take the focus: losing it closes the list -->
    <div
      role="presentation"
      onmousedown={(event) => event.preventDefault()}
      class="absolute top-full right-3 z-20 mt-4 max-h-75 min-w-28 overflow-y-auto rounded-lg bg-white shadow-dropdown md:right-0"
    >
      <p aria-hidden="true" class="mx-5 border-b border-grey-100 py-3 text-grey-500 md:hidden">{label}</p>
      <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`}>
        {#each options as option, index (option.value)}
          <!-- The keyboard is handled by the button, which keeps the focus -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <li
            id={optionId(index)}
            role="option"
            aria-selected={index === selected}
            aria-disabled={option.disabled}
            onclick={() => choose(index)}
            class={[
              'group rounded-lg px-5 whitespace-nowrap',
              option.disabled ? 'cursor-not-allowed text-grey-500' : 'cursor-pointer hover:bg-beige-100',
              index === selected && 'font-bold',
              index === active && usingKeyboard && 'bg-beige-100 outline-2 -outline-offset-2 outline-green',
            ]}
          >
            <span class="block border-b border-grey-100 py-3 group-last:border-b-0">{option.label}</span>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>
