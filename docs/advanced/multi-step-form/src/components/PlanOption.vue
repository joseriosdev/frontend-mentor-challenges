<script setup lang="ts">
import { computed } from 'vue'
import advancedIcon from '@/assets/images/icon-advanced.svg'
import arcadeIcon from '@/assets/images/icon-arcade.svg'
import proIcon from '@/assets/images/icon-pro.svg'
import { formatPrice, priceFor } from '@/lib/pricing'
import type { Billing, Plan, PlanId } from '@/types'

const props = defineProps<{ plan: Plan; billing: Billing; checked: boolean }>()
const emit = defineEmits<{ select: [id: PlanId] }>()

// Icons live here, not in catalog.ts, so the data stays importable in Node tests.
const ICONS: Record<PlanId, string> = { arcade: arcadeIcon, advanced: advancedIcon, pro: proIcon }

const price = computed(() => formatPrice(priceFor(props.plan, props.billing), props.billing))
</script>

<template>
  <!-- A native radio inside a label: arrow keys, one-of-many and the radio role come for free -->
  <label class="plan" :class="{ 'plan--checked': checked }">
    <input
      class="plan__input"
      type="radio"
      name="plan"
      :value="plan.id"
      :checked="checked"
      @change="emit('select', plan.id)"
    />
    <img class="plan__icon" :src="ICONS[plan.id]" alt="" width="40" height="40" />
    <span class="plan__text">
      <span class="plan__name">{{ plan.name }}</span>
      <span class="plan__price">{{ price }}</span>
      <span v-if="billing === 'yearly'" class="plan__free">2 months free</span>
    </span>
  </label>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.plan {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem;
  border: 1px solid var(--color-purple-200);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s;

  @include hover {
    border-color: var(--color-purple-600);
  }

  &--checked {
    border-color: var(--color-purple-600);
    background-color: var(--color-blue-50);
  }

  // The input is invisible, so the card shows its keyboard focus.
  &:has(:focus-visible) {
    @include focus-ring;
  }

  @include mq(md) {
    flex-direction: column;
    gap: 2.5rem;
    min-height: 10rem;
  }
}

// Invisible but covering the whole card: every click lands on the real radio.
.plan__input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.plan__icon {
  flex-shrink: 0;
  width: 2.5rem;
}

.plan__text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.plan__name {
  font-weight: var(--font-medium);
  line-height: 1.2;
}

.plan__price {
  font-size: 0.875rem;
  color: var(--color-grey-500);
}

.plan__free {
  font-size: 0.75rem;
}
</style>
