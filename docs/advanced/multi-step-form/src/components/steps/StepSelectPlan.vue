<script setup lang="ts">
import BillingToggle from '@/components/BillingToggle.vue'
import PlanOption from '@/components/PlanOption.vue'
import StepHeader from '@/components/StepHeader.vue'
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'
import { PLANS } from '@/data/catalog'

const { state, selectPlan } = useSubscriptionForm()
</script>

<template>
  <section>
    <StepHeader
      title="Select your plan"
      description="You have the option of monthly or yearly billing."
    />
    <!-- data-invalid: App.vue focuses the first radio after a failed "Next Step" -->
    <fieldset
      class="plans"
      :data-invalid="state.errors.plan ? '' : undefined"
      :aria-describedby="state.errors.plan ? 'plan-error' : undefined"
    >
      <legend class="visually-hidden">Plan</legend>
      <PlanOption
        v-for="plan in PLANS"
        :key="plan.id"
        :plan="plan"
        :billing="state.billing"
        :checked="state.planId === plan.id"
        @select="selectPlan"
      />
    </fieldset>
    <p v-if="state.errors.plan" id="plan-error" class="plans__error" role="alert">
      {{ state.errors.plan }}
    </p>
    <BillingToggle v-model="state.billing" />
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.plans {
  display: grid;
  gap: 0.75rem;

  @include mq(md) {
    grid-template-columns: repeat(3, 1fr);
    gap: 1.125rem;
  }
}

.plans__error {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  font-weight: var(--font-bold);
  color: var(--color-red-500);
}
</style>
