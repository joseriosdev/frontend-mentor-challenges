<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  id: string
  label: string
  type: 'text' | 'email' | 'tel'
  placeholder: string
  autocomplete: string
  error?: string
}>()

// `v-model` on <FormField> reads and writes this, like on a native input.
const model = defineModel<string>({ required: true })

const errorId = computed(() => `${props.id}-error`)
</script>

<template>
  <div class="field" :class="{ 'field--invalid': error }">
    <div class="field__header">
      <label class="field__label" :for="id">{{ label }}</label>
      <p v-if="error" :id="errorId" class="field__error">{{ error }}</p>
    </div>
    <input
      :id="id"
      v-model="model"
      class="field__input"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? errorId : undefined"
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.field__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  margin-bottom: 0.25rem;

  @include mq(md) {
    margin-bottom: 0.5rem;
  }
}

.field__label {
  font-size: 0.75rem;

  @include mq(md) {
    font-size: 0.875rem;
  }
}

.field__error {
  font-size: 0.75rem;
  font-weight: var(--font-bold);
  color: var(--color-red-500);

  @include mq(md) {
    font-size: 0.875rem;
  }
}

.field__input {
  width: 100%;
  height: 2.5rem;
  padding-inline: 1rem;
  border: 1px solid var(--color-purple-200);
  border-radius: var(--radius-sm);
  font-weight: var(--font-medium);
  color: var(--color-blue-950);
  transition: border-color 0.2s;

  &::placeholder {
    color: var(--color-grey-500);
    opacity: 1;
  }

  @include hover {
    border-color: var(--color-purple-600);
  }

  &:focus {
    border-color: var(--color-purple-600);
    outline: none;
  }

  &:focus-visible {
    @include focus-ring(1px);
  }

  .field--invalid & {
    border-color: var(--color-red-500);
  }

  @include mq(md) {
    height: 3rem;
    border-radius: var(--radius-md);
  }
}
</style>
