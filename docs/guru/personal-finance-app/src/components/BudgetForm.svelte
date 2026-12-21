<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { CATEGORIES, THEMES } from '../lib/constants';
  import { formatMoney } from '../lib/money';
  import type { Budget } from '../lib/types';
  import { validateBudget, type BudgetFields } from '../lib/validate';
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';
  import Select from './Select.svelte';
  import TextField from './TextField.svelte';

  type Props = {
    /** The budget to edit. Left out, the form adds a new one. */
    budget?: Budget;
    /** The budgets that aren't being edited. */
    others: readonly Budget[];
    onsave: (budget: Budget) => void;
    onclose: () => void;
  };
  let { budget, others, onsave, onclose }: Props = $props();

  const usedCategories = $derived(new Set(others.map(({ category }) => category)));
  const usedThemes = $derived(new Set(others.map(({ theme }) => theme)));

  const categoryOptions = $derived(
    CATEGORIES.map((name) => ({ value: name, label: name, disabled: usedCategories.has(name) })),
  );
  const themeOptions = $derived(
    THEMES.map(({ id, name, color }) => ({ value: id, label: name, color, disabled: usedThemes.has(id) })),
  );

  // Read once: from here on the fields belong to the user
  const fields = $state<BudgetFields>(
    untrack(() => ({
      category: budget?.category ?? CATEGORIES.find((name) => !usedCategories.has(name)) ?? CATEGORIES[0],
      maximum: budget ? formatMoney(budget.maximum, 'short').replace('$', '') : '',
      theme: budget?.theme ?? THEMES.find(({ id }) => !usedThemes.has(id))?.id ?? THEMES[0].id,
    })),
  );

  // No errors before the first submit. After it they follow every change.
  let submitted = $state(false);
  const result = $derived(validateBudget(fields, others));
  const errors = $derived(submitted && !result.ok ? result.errors : {});

  let modal: Modal;
  let categorySelect: Select<BudgetFields['category']>;
  let maximumField: TextField;
  let themeSelect: Select<BudgetFields['theme']>;

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted = true;
    if (result.ok) {
      onsave(result.value);
      modal.close();
      return;
    }
    await tick(); // the message must exist when the field gets the focus, or it isn't read out
    if (errors.category) categorySelect.focus();
    else if (errors.maximum) maximumField.focus();
    else themeSelect.focus();
  }
</script>

<Modal
  bind:this={modal}
  title={budget ? 'Edit Budget' : 'Add New Budget'}
  description={budget
    ? 'As your budgets change, feel free to update your spending limits.'
    : 'Choose a category to set a spending budget. These categories can help you monitor spending.'}
  {onclose}
>
  <form novalidate {onsubmit} class="flex flex-col gap-4">
    <Select
      bind:this={categorySelect}
      label="Budget Category"
      options={categoryOptions}
      value={fields.category}
      onchange={(category) => (fields.category = category)}
      error={errors.category}
    />
    <TextField
      bind:this={maximumField}
      label="Maximum Spend"
      prefix="$"
      placeholder="e.g. 2000"
      bind:value={fields.maximum}
      error={errors.maximum}
    />
    <Select
      bind:this={themeSelect}
      label="Theme"
      options={themeOptions}
      value={fields.theme}
      onchange={(theme) => (fields.theme = theme)}
      error={errors.theme}
    />
    <Button type="submit" class="mt-1 w-full">{budget ? 'Save Changes' : 'Add Budget'}</Button>
  </form>
</Modal>
