<script setup lang="ts">
import AddOnOption from '@/components/AddOnOption.vue'
import StepHeader from '@/components/StepHeader.vue'
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'
import { ADD_ONS } from '@/data/catalog'

const { state, toggleAddOn } = useSubscriptionForm()
</script>

<template>
  <section>
    <StepHeader title="Pick add-ons" description="Add-ons help enhance your gaming experience." />
    <fieldset class="addons">
      <legend class="visually-hidden">Add-ons</legend>
      <AddOnOption
        v-for="addOn in ADD_ONS"
        :key="addOn.id"
        :add-on="addOn"
        :billing="state.billing"
        :checked="state.addOnIds.includes(addOn.id)"
        @toggle="toggleAddOn"
      />
    </fieldset>
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.addons {
  display: grid;
  gap: 0.75rem;

  @include mq(md) {
    gap: 1rem;
  }
}
</style>
