<script setup lang="ts">
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'

const { state, back } = useSubscriptionForm()
</script>

<template>
  <div class="form-nav">
    <div class="form-nav__inner">
      <button v-if="state.step > 1" type="button" class="form-nav__back" @click="back">
        Go Back
      </button>
      <!-- type="submit": the form's submit handler validates and moves on (Enter works too) -->
      <button
        type="submit"
        class="form-nav__next"
        :class="{ 'form-nav__next--confirm': state.step === 4 }"
      >
        {{ state.step === 4 ? 'Confirm' : 'Next Step' }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

// Mobile: a white bar stuck to the bottom of the viewport.
.form-nav {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  padding: 1rem;
  background-color: var(--color-white);

  @include mq(lg) {
    position: static;
    padding: 0 0 1rem;
    background-color: transparent;
  }
}

.form-nav__inner {
  display: flex;
  align-items: center;
  max-width: 33.75rem;
  margin-inline: auto;
}

.form-nav__back {
  padding: 0;
  border: 0;
  background: none;
  font-size: 0.875rem;
  font-weight: var(--font-medium);
  color: var(--color-grey-500);
  transition: color 0.2s;

  @include hover {
    color: var(--color-blue-950);
  }

  &:focus-visible {
    @include focus-ring;
  }

  @include mq(md) {
    font-size: 1rem;
  }
}

.form-nav__next {
  height: 2.5rem;
  margin-left: auto; // stays on the right even when there is no Go Back
  padding-inline: 1rem;
  border: 0;
  border-radius: var(--radius-sm);
  background-color: var(--color-blue-950);
  font-size: 0.875rem;
  font-weight: var(--font-medium);
  color: var(--color-white);
  transition: background-color 0.2s;

  @include hover {
    background-color: var(--color-blue-950-hover);
  }

  &:focus-visible {
    @include focus-ring;
  }

  &--confirm {
    background-color: var(--color-purple-600);

    @include hover {
      background-color: var(--color-purple-600-hover);
    }
  }

  @include mq(md) {
    height: 3rem;
    padding-inline: 1.5rem;
    border-radius: var(--radius-md);
    font-size: 1rem;
  }
}
</style>
