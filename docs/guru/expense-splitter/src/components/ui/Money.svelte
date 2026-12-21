<script lang="ts">
  import { formatMoney, formatSigned, spokenMoney } from '../../lib/domain/money';
  import type { Currency, Minor } from '../../lib/domain/types';
  import { prefs } from '../../lib/stores/prefs.svelte';

  interface Props {
    amount: Minor;
    currency: Currency;
    /** Adds a plus to positive amounts */
    signed?: boolean;
    class?: string;
  }
  let { amount, currency, signed = false, class: className }: Props = $props();

  const text = $derived((signed ? formatSigned : formatMoney)(amount, currency, prefs.numberFormat));
  const spoken = $derived((amount < 0 ? 'minus ' : '') + spokenMoney(amount, currency));
</script>

<span class={['font-mono whitespace-nowrap tabular-nums', className]}>
  <span aria-hidden="true">{text}</span><span class="sr-only">{spoken}</span>
</span>
