<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'

defineProps<{ title: string; description: string }>()

const { navigated } = useSubscriptionForm()
const heading = useTemplateRef<HTMLHeadingElement>('heading')

// Each step is a new component, so this runs on every step change.
// Moving focus to the heading makes screen readers announce the new step.
onMounted(() => {
  if (navigated.value) heading.value?.focus()
})
</script>

<template>
  <header class="step-header">
    <h1 ref="heading" class="step-header__title" tabindex="-1">{{ title }}</h1>
    <p class="step-header__description">{{ description }}</p>
  </header>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.step-header {
  margin-bottom: 1.5rem;

  @include mq(md) {
    margin-bottom: 2.5rem;
  }
}

.step-header__title {
  font-size: 1.5rem;
  font-weight: var(--font-bold);
  line-height: 1.2;

  // Focused by script only: it is not interactive, so no ring.
  &:focus {
    outline: none;
  }

  @include mq(md) {
    font-size: 2rem;
  }
}

.step-header__description {
  margin-top: 0.75rem;
  line-height: 1.56;
  color: var(--color-grey-500);

  @include mq(md) {
    margin-top: 0.5rem;
  }
}
</style>
