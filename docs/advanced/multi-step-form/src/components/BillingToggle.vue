<script setup lang="ts">
import type { Billing } from '@/types'

// `v-model` on <BillingToggle> is a Billing; the switch is "on" for yearly.
const model = defineModel<Billing>({ required: true })

function onSwitch(event: Event) {
  model.value = (event.target as HTMLInputElement).checked ? 'yearly' : 'monthly'
}
</script>

<template>
  <div class="billing">
    <!-- Mouse shortcuts only: the switch is the keyboard and screen-reader control -->
    <span
      class="billing__word"
      :class="{ 'billing__word--active': model === 'monthly' }"
      aria-hidden="true"
      @click="model = 'monthly'"
      >Monthly</span
    >
    <input
      class="billing__switch"
      type="checkbox"
      role="switch"
      aria-label="Yearly billing"
      :checked="model === 'yearly'"
      @change="onSwitch"
    />
    <span
      class="billing__word"
      :class="{ 'billing__word--active': model === 'yearly' }"
      aria-hidden="true"
      @click="model = 'yearly'"
      >Yearly</span
    >
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.billing {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  height: 3rem;
  margin-top: 1.5rem;
  border-radius: var(--radius-md);
  background-color: var(--color-blue-50);

  @include mq(md) {
    margin-top: 2rem;
  }
}

.billing__word {
  font-size: 0.875rem;
  font-weight: var(--font-medium);
  color: var(--color-grey-500);
  cursor: pointer;
  user-select: none;
  transition: color 0.2s;

  &--active {
    color: var(--color-blue-950);
  }
}

// A styled native checkbox: track + knob drawn with ::before.
.billing__switch {
  position: relative;
  flex-shrink: 0;
  width: 2.375rem;
  height: 1.25rem;
  margin: 0;
  border-radius: 999px;
  background-color: var(--color-blue-950);
  cursor: pointer;
  appearance: none;

  &::before {
    content: '';
    position: absolute;
    top: 0.25rem;
    left: 0.25rem;
    width: 0.75rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background-color: var(--color-white);
    transition: translate 0.2s ease;
  }

  &:checked::before {
    translate: 1.125rem 0;
  }

  &:focus-visible {
    @include focus-ring;
  }
}
</style>
