<script setup lang="ts">
import FormField from '@/components/FormField.vue'
import StepHeader from '@/components/StepHeader.vue'
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'

const { state } = useSubscriptionForm()
</script>

<template>
  <section>
    <StepHeader
      title="Personal info"
      description="Please provide your name, email address, and phone number."
    />
    <div class="fields">
      <FormField
        id="name"
        v-model="state.info.name"
        label="Name"
        type="text"
        placeholder="e.g. Stephen King"
        autocomplete="name"
        :error="state.errors.name"
      />
      <FormField
        id="email"
        v-model="state.info.email"
        label="Email Address"
        type="email"
        placeholder="e.g. stephenking@lorem.com"
        autocomplete="email"
        :error="state.errors.email"
      />
      <FormField
        id="phone"
        v-model="state.info.phone"
        label="Phone Number"
        type="tel"
        placeholder="e.g. +1 234 567 890"
        autocomplete="tel"
        :error="state.errors.phone"
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.fields {
  display: grid;
  gap: 1rem;

  @include mq(md) {
    gap: 1.5rem;
  }
}
</style>
