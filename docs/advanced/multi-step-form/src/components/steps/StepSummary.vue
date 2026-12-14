<script setup lang="ts">
import { computed } from 'vue'
import StepHeader from '@/components/StepHeader.vue'
import { useSubscriptionForm } from '@/composables/useSubscriptionForm'
import { formatPrice, priceFor } from '@/lib/pricing'

const { state, plan, selectedAddOns, total, goBackTo } = useSubscriptionForm()

// Everything here is derived from the form state: the summary can't disagree with the selection.
const isYearly = computed(() => state.billing === 'yearly')
const format = (amount: number, sign = false) => formatPrice(amount, state.billing, { sign })
</script>

<template>
  <section>
    <StepHeader
      title="Finishing up"
      description="Double-check everything looks OK before confirming."
    />
    <div v-if="plan" class="summary">
      <div class="summary__plan">
        <div>
          <p class="summary__plan-name">{{ plan.name }} ({{ isYearly ? 'Yearly' : 'Monthly' }})</p>
          <button type="button" class="summary__change" @click="goBackTo(2)">
            Change<span class="visually-hidden"> plan</span>
          </button>
        </div>
        <p class="summary__plan-price">{{ format(priceFor(plan, state.billing)) }}</p>
      </div>
      <dl v-if="selectedAddOns.length" class="summary__addons">
        <div v-for="addOn in selectedAddOns" :key="addOn.id" class="summary__row">
          <dt>{{ addOn.name }}</dt>
          <dd>{{ format(priceFor(addOn, state.billing), true) }}</dd>
        </div>
      </dl>
    </div>
    <dl class="summary__total">
      <dt>Total (per {{ isYearly ? 'year' : 'month' }})</dt>
      <dd>{{ format(total) }}</dd>
    </dl>
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.summary {
  padding: 1rem;
  border-radius: var(--radius-md);
  background-color: var(--color-blue-50);

  @include mq(md) {
    padding: 1rem 1.5rem 1.5rem;
  }
}

.summary__plan {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.summary__plan-name {
  font-size: 0.875rem;
  font-weight: var(--font-medium);

  @include mq(md) {
    font-size: 1rem;
  }
}

.summary__change {
  padding: 0;
  border: 0;
  background: none;
  font-size: 0.875rem;
  color: var(--color-grey-500);
  text-decoration: underline;
  text-underline-offset: 0.1em;
  transition: color 0.2s;

  @include hover {
    color: var(--color-purple-600);
  }

  &:focus-visible {
    @include focus-ring;
  }
}

.summary__plan-price {
  font-size: 0.875rem;
  font-weight: var(--font-bold);

  @include mq(md) {
    font-size: 1rem;
  }
}

.summary__addons {
  display: grid;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-purple-200);

  @include mq(md) {
    gap: 1rem;
    margin-top: 1.5rem;
    padding-top: 1rem;
  }
}

.summary__row,
.summary__total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.875rem;

  dt {
    color: var(--color-grey-500);
  }

  dd {
    margin: 0;
  }
}

.summary__total {
  padding: 1.5rem 1rem 0;

  dd {
    font-size: 1rem;
    font-weight: var(--font-bold);
    color: var(--color-purple-600);
  }

  @include mq(md) {
    padding-inline: 1.5rem;

    dd {
      font-size: 1.25rem;
    }
  }
}
</style>
