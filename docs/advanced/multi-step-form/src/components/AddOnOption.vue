<script setup lang="ts">
import { computed } from 'vue'
import { formatPrice, priceFor } from '@/lib/pricing'
import type { AddOn, AddOnId, Billing } from '@/types'

const props = defineProps<{ addOn: AddOn; billing: Billing; checked: boolean }>()
const emit = defineEmits<{ toggle: [id: AddOnId] }>()

const price = computed(() =>
  formatPrice(priceFor(props.addOn, props.billing), props.billing, { sign: true }),
)
</script>

<template>
  <label class="addon" :class="{ 'addon--checked': checked }">
    <input
      class="addon__checkbox"
      type="checkbox"
      :checked="checked"
      @change="emit('toggle', addOn.id)"
    />
    <span class="addon__text">
      <span class="addon__name">{{ addOn.name }}</span>
      <span class="addon__description">{{ addOn.description }}</span>
    </span>
    <span class="addon__price">{{ price }}</span>
  </label>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.addon {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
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

  @include mq(md) {
    gap: 1.5rem;
    padding: 1.125rem 1.5rem;
  }
}

// A native checkbox redrawn: keyboard, label click and the checkbox role still work.
.addon__checkbox {
  flex-shrink: 0;
  width: 1.25rem;
  aspect-ratio: 1;
  margin: 0;
  border: 1px solid var(--color-purple-200);
  border-radius: var(--radius-sm);
  background: var(--color-white) center no-repeat;
  cursor: pointer;
  appearance: none;
  transition:
    background-color 0.2s,
    border-color 0.2s;

  &:checked {
    border-color: var(--color-purple-600);
    background-color: var(--color-purple-600);
    background-image: url('@/assets/images/icon-checkmark.svg');
  }

  &:focus-visible {
    @include focus-ring;
  }
}

.addon__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.addon__name {
  font-size: 0.875rem;
  font-weight: var(--font-medium);
  line-height: 1.2;

  @include mq(md) {
    font-size: 1rem;
  }
}

.addon__description {
  font-size: 0.75rem;
  color: var(--color-grey-500);

  @include mq(md) {
    font-size: 0.875rem;
  }
}

.addon__price {
  font-size: 0.75rem;
  color: var(--color-purple-600);

  @include mq(md) {
    font-size: 0.875rem;
  }
}
</style>
