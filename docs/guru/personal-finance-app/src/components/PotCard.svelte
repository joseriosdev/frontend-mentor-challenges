<script lang="ts">
  import { themeColor } from '../lib/constants';
  import { percentSaved } from '../lib/pots';
  import type { Pot } from '../lib/types';
  import ActionMenu from './ActionMenu.svelte';
  import Button from './Button.svelte';
  import PotProgress from './PotProgress.svelte';

  type Props = {
    pot: Pot;
    onedit: () => void;
    ondelete: () => void;
    ondeposit: () => void;
    onwithdraw: () => void;
  };
  let { pot, onedit, ondelete, ondeposit, onwithdraw }: Props = $props();

  const { name, total, target } = $derived(pot);
  const color = $derived(themeColor(pot.theme));
</script>

<!-- Not a Card: the design gives pots less padding, and more room below until xl -->
<div class="flex min-w-0 flex-col gap-10.75 rounded-xl bg-white px-5 pt-6 pb-9.5 md:px-6 xl:pb-6">
  <div class="flex items-center gap-4">
    <span class="size-4 shrink-0 rounded-full forced-color-adjust-none" style:background-color={color}></span>
    <h2 class="type-2 min-w-0 wrap-anywhere">{name}</h2>
    <!-- Negative margins: the button's 44px touch area doesn't move the design's icon -->
    <div class="-my-3 -mr-3.75 ml-auto">
      <ActionMenu
        label={`Options for ${name}`}
        items={[
          { label: 'Edit Pot', onselect: onedit },
          { label: 'Delete Pot', onselect: ondelete, destructive: true },
        ]}
      />
    </div>
  </div>

  <PotProgress
    label="Total Saved"
    barLabel={`${name} pot saved`}
    {total}
    {target}
    bars={[{ percent: percentSaved(total, target), color }]}
  />

  <div class="grid grid-cols-2 gap-4">
    <Button variant="secondary" class="px-2!" onclick={ondeposit}>
      + Add Money <span class="sr-only">to {name}</span>
    </Button>
    <Button variant="secondary" class="px-2!" disabled={total === 0} onclick={onwithdraw}>
      Withdraw <span class="sr-only">from {name}</span>
    </Button>
  </div>
</div>
