<script lang="ts">
  import Monitor from '@lucide/svelte/icons/monitor';
  import Moon from '@lucide/svelte/icons/moon';
  import Sun from '@lucide/svelte/icons/sun';
  import { prefs } from '../../lib/stores/prefs.svelte';

  const options = [
    { value: 'system', label: 'System', Icon: Monitor },
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon },
  ] as const;

  const id = $props.id();
</script>

<fieldset class="flex rounded-md border border-border p-0.5">
  <legend class="sr-only">Theme</legend>
  {#each options as { value, label, Icon } (value)}
    <label
      title={label}
      class="grid size-11 cursor-pointer place-items-center rounded-md text-text-tertiary transition-colors hover:text-text-primary has-checked:bg-accent-subtle has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-focus pointer-fine:size-8 forced-colors:has-checked:outline-1"
    >
      <input type="radio" name={id} {value} bind:group={prefs.theme} class="sr-only" />
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      <span class="sr-only">{label}</span>
    </label>
  {/each}
</fieldset>
