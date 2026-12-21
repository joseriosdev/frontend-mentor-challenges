<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Member } from '../../lib/domain/types';
  import Avatar from '../ui/Avatar.svelte';

  /**
   * Avatar chips around native inputs: radios for one person (who paid), checkboxes for
   * several (who shares it). The inputs give arrow keys, Space and the screen reader's
   * "checked, 2 of 4" for free; the chip is only how they look.
   *
   * Controlled: the form owns the value and this only reports changes, so there is one
   * source of truth.
   */
  type Props = {
    members: Member[];
    legend: string;
    /** Extra content beside the legend, such as "3 of 4 members" and All / None */
    aside?: Snippet;
    /** The error or hint below the chips. aria-invalid isn't allowed on a group, so the error is described. */
    describedby?: string;
  } & (
    | { mode: 'radio'; value: string; onchange: (id: string) => void }
    | { mode: 'checkbox'; selected: string[]; onchange: (ids: string[]) => void }
  );

  let props: Props = $props();
  const name = $props.id();

  /** Keeps the members' order, whatever order they were ticked in */
  function toggle(selected: string[], id: string, checked: boolean): string[] {
    return props.members.filter((member) => (member.id === id ? checked : selected.includes(member.id))).map((m) => m.id);
  }

  const chip =
    'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border py-1 pr-3.5 pl-1.5 text-sm transition-colors hover:bg-bg-tertiary has-checked:border-accent has-checked:bg-accent-subtle has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus forced-colors:has-checked:outline-2';
</script>

<fieldset aria-describedby={props.describedby}>
  <!-- A floated legend can share its line: the browser's default legend can't sit in a flex row -->
  <legend class="float-left min-h-8 content-center text-sm font-medium">{props.legend}</legend>
  {#if props.aside}
    <div class="float-right flex min-h-8 items-center gap-1 text-sm">{@render props.aside()}</div>
  {/if}
  <div class="clear-both flex flex-wrap gap-2 pt-1">
    {#each props.members as member (member.id)}
      <label class={chip}>
        {#if props.mode === 'radio'}
          {const onchange = $derived(props.onchange)}
          <input
            type="radio"
            class="sr-only"
            {name}
            value={member.id}
            checked={props.value === member.id}
            onchange={() => onchange(member.id)}
          />
        {:else}
          {const { selected, onchange } = $derived(props)}
          <input
            type="checkbox"
            class="sr-only"
            value={member.id}
            checked={selected.includes(member.id)}
            onchange={(event) => onchange(toggle(selected, member.id, event.currentTarget.checked))}
          />
        {/if}
        <Avatar {member} />
        {member.isSelf ? 'You' : member.name}
      </label>
    {/each}
  </div>
</fieldset>
