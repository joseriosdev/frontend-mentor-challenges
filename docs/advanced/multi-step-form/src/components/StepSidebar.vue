<script setup lang="ts">
import { STEPS } from '@/data/catalog'
import type { StepNumber } from '@/types'

defineProps<{ current: StepNumber }>()
</script>

<template>
  <nav class="sidebar" aria-label="Form progress">
    <ol class="sidebar__list">
      <li
        v-for="step in STEPS"
        :key="step.number"
        class="sidebar__step"
        :class="{ 'sidebar__step--active': step.number === current }"
        :aria-current="step.number === current ? 'step' : undefined"
      >
        <span class="sidebar__number" aria-hidden="true">{{ step.number }}</span>
        <span class="sidebar__text">
          <span class="sidebar__label">Step {{ step.number }}</span>
          <span class="sidebar__title">{{ step.title }}</span>
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.sidebar {
  height: 10.75rem;
  background: var(--color-purple-600) url('@/assets/images/bg-sidebar-mobile.svg') center / cover
    no-repeat;

  @include mq(lg) {
    height: auto;
    border-radius: var(--radius-lg);
    background-image: url('@/assets/images/bg-sidebar-desktop.svg');
    background-position: bottom center;
  }
}

.sidebar__list {
  display: flex;
  justify-content: center;
  gap: 1rem;
  padding-top: 2rem;

  @include mq(lg) {
    flex-direction: column;
    gap: 2rem;
    padding: 2.5rem 2rem;
  }
}

.sidebar__step {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.sidebar__number {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 2.0625rem;
  aspect-ratio: 1;
  border: 1px solid var(--color-white);
  border-radius: 50%;
  font-size: 0.875rem;
  font-weight: var(--font-bold);
  color: var(--color-white);
  transition:
    background-color 0.2s,
    color 0.2s;

  .sidebar__step--active & {
    border-color: var(--color-blue-200);
    background-color: var(--color-blue-200);
    color: var(--color-blue-950);
  }
}

// Mobile shows only the circles; the text stays for screen readers.
.sidebar__text {
  @include visually-hidden;

  @include mq(lg) {
    @include visually-hidden-undo;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    line-height: 1.3;
    text-transform: uppercase;
  }
}

.sidebar__label {
  font-size: 0.75rem;
  color: var(--color-blue-300);
}

.sidebar__title {
  font-size: 0.875rem;
  font-weight: var(--font-bold);
  letter-spacing: 0.0625rem;
  color: var(--color-white);
}
</style>
