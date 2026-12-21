<script lang="ts" generics="T extends string | null">
  import iconSelected from '../assets/icons/icon-selected.svg';
  import { nextEnabledIndex, typeahead } from '../lib/listbox';
  import Icon, { type IconName } from './Icon.svelte';

  type Props = {
    label: string;
    /** A color shows a dot. A disabled option is labelled "Already used". */
    options: readonly { value: T; label: string; color?: string; disabled?: boolean }[];
    value: T;
    onchange: (value: T) => void;
    /**
     * With an icon it is a list filter: label beside it, and only the icon below md.
     * Without one it is a form field: label above it, full width.
     */
    icon?: IconName;
    error?: string;
  };
  let { label, options, value, onchange, icon, error }: Props = $props();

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

  export function focus() {
    button.focus();
  }

  // Like a native select: a label only focuses, while on a button it would also click
  function focusFromLabel(event: MouseEvent) {
    event.preventDefault();
    button.focus();
  }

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

{#snippet dot(color: string, faded = false)}
  <span class={['size-4 shrink-0 rounded-full forced-color-adjust-none', faded && 'opacity-25']} style:background-color={color}></span>
{/snippet}

<div class={['relative flex', icon ? 'items-center gap-2' : 'flex-col gap-1']}>
  <!-- Only a shortcut for the mouse: the keyboard reaches the button with Tab -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <label
    id={`${id}-label`}
    for={`${id}-button`}
    onclick={focusFromLabel}
    class={['text-grey-500', icon ? 'hidden md:inline' : 'type-5 font-bold']}
  >
    {label}
  </label>

  <button
    bind:this={button}
    id={`${id}-button`}
    type="button"
    role="combobox"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={open ? `${id}-list` : undefined}
    aria-activedescendant={open ? optionId(active) : undefined}
    aria-labelledby={`${id}-label`}
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={error ? `${id}-error` : undefined}
    onclick={toggle}
    onblur={() => (open = false)}
    {onkeydown}
    {onkeyup}
    class={[
      'flex h-11.25 items-center rounded-lg whitespace-nowrap motion-safe:transition-colors',
      icon
        ? 'w-11 justify-center gap-4 md:w-auto md:border md:px-5'
        : 'w-full gap-3 border bg-white px-5',
      error
        ? 'border-red'
        : ['hover:border-grey-900 focus:border-grey-900', open ? 'border-grey-900' : 'border-beige-500'],
    ]}
  >
    {#if icon}<Icon name={icon} class="md:hidden" />{/if}
    {#if options[selected]?.color}{@render dot(options[selected].color)}{/if}
    <span class={icon ? 'sr-only md:not-sr-only' : ''}>{options[selected]?.label}</span>
    <Icon name="caret-down" class={[icon ? 'max-md:hidden' : 'ml-auto', open && 'rotate-180']} />
  </button>

  {#if error}<p id={`${id}-error`} class="type-5 text-red">{error}</p>{/if}

  {#if open}
    <!-- Pressing the mouse here must not take the focus: losing it closes the list -->
    <div
      role="presentation"
      onmousedown={(event) => event.preventDefault()}
      class={[
        'absolute top-full z-20 mt-4 max-h-75 overflow-y-auto rounded-lg bg-white shadow-dropdown forced-colors:border',
        icon ? 'right-3 min-w-28 md:right-0' : 'inset-x-0',
      ]}
    >
      {#if icon}
        <p aria-hidden="true" class="mx-5 border-b border-grey-100 py-3 text-grey-500 md:hidden">{label}</p>
      {/if}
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
              index === selected && !option.color && 'font-bold',
              index === active && usingKeyboard && 'bg-beige-100 outline-2 -outline-offset-2 outline-green',
            ]}
          >
            <span class="flex items-center gap-3 border-b border-grey-100 py-3 group-last:border-b-0">
              {#if option.color}{@render dot(option.color, option.disabled)}{/if}
              {option.label}
              {#if option.disabled}
                <span class="type-5 ml-auto">Already used</span>
              {:else if option.color && index === selected}
                <img src={iconSelected} alt="" width="14" height="14" class="ml-auto" />
              {/if}
            </span>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>
