<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { THEMES } from '../lib/constants';
  import { formatMoney } from '../lib/money';
  import { POT_NAME_LENGTH } from '../lib/pots';
  import type { Pot } from '../lib/types';
  import { validatePot, type PotFields } from '../lib/validate';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import Select from './Select.svelte';
  import TextField from './TextField.svelte';

  type Props = {
    /** The pot to edit. Left out, the form adds a new one. */
    pot?: Pot;
    /** The pots that aren't being edited. */
    others: readonly Pot[];
    onsave: (changes: Pick<Pot, 'name' | 'target' | 'theme'>) => void;
    onclose: () => void;
  };
  let { pot, others, onsave, onclose }: Props = $props();

  const usedThemes = $derived(new Set(others.map(({ theme }) => theme)));
  const themeOptions = $derived(
    THEMES.map(({ id, name, color }) => ({ value: id, label: name, color, disabled: usedThemes.has(id) })),
  );

  // Read once: from here on the fields belong to the user
  const fields = $state<PotFields>(
    untrack(() => ({
      name: pot?.name ?? '',
      target: pot ? formatMoney(pot.target, 'short').replace('$', '') : '',
      theme: pot?.theme ?? THEMES.find(({ id }) => !usedThemes.has(id))?.id ?? THEMES[0].id,
    })),
  );
  const left = $derived(POT_NAME_LENGTH - fields.name.length);

  // No errors before the first submit. After it they follow every change.
  let submitted = $state(false);
  const result = $derived(validatePot(fields, others, pot?.total));
  const errors = $derived(submitted && !result.ok ? result.errors : {});

  let modal: Modal;
  let nameField: TextField;
  let targetField: TextField;
  let themeSelect: Select<PotFields['theme']>;

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    if (result.ok) {
      onsave(result.value);
      modal.close();
      return;
    }
    await tick(); // the message must exist when the field gets the focus, or it isn't read out
    if (errors.name) nameField.focus();
    else if (errors.target) targetField.focus();
    else themeSelect.focus();
  }
</script>

<Modal
  bind:this={modal}
  title={pot ? 'Edit Pot' : 'Add New Pot'}
  description={pot
    ? 'If your saving targets change, feel free to update your pots.'
    : 'Create a pot to set savings targets. These can help keep you on track as you save for special purchases.'}
  {onclose}
>
  <form novalidate {onsubmit} class="flex flex-col gap-4">
    <TextField
      bind:this={nameField}
      label="Pot Name"
      placeholder="e.g. Rainy Days"
      maxlength={POT_NAME_LENGTH}
      bind:value={fields.name}
      error={errors.name}
      hint={`${left} ${left === 1 ? 'character' : 'characters'} left`}
    />
    <TextField
      bind:this={targetField}
      label="Target"
      prefix="$"
      placeholder="e.g. 2000"
      bind:value={fields.target}
      error={errors.target}
    />
    <Select
      bind:this={themeSelect}
      label="Theme"
      options={themeOptions}
      value={fields.theme}
      onchange={(theme) => (fields.theme = theme)}
      error={errors.theme}
    />
    <Button type="submit" class="mt-1 w-full">{pot ? 'Save Changes' : 'Add Pot'}</Button>
  </form>
</Modal>
