<script setup lang="ts">
import { nextTick, provide, useTemplateRef, type Component } from 'vue'
import FormNav from '@/components/FormNav.vue'
import StepSidebar from '@/components/StepSidebar.vue'
import StepAddOns from '@/components/steps/StepAddOns.vue'
import StepPersonalInfo from '@/components/steps/StepPersonalInfo.vue'
import StepSelectPlan from '@/components/steps/StepSelectPlan.vue'
import StepSummary from '@/components/steps/StepSummary.vue'
import ThankYou from '@/components/steps/ThankYou.vue'
import { SUBSCRIPTION_FORM_KEY, createSubscriptionForm } from '@/composables/useSubscriptionForm'
import type { StepNumber } from '@/types'

// The single owner of the form state, shared with every descendant.
const form = createSubscriptionForm()
provide(SUBSCRIPTION_FORM_KEY, form)
const { state } = form

// No router: the step number picks the component.
const STEP_COMPONENTS: Record<StepNumber, Component> = {
  1: StepPersonalInfo,
  2: StepSelectPlan,
  3: StepAddOns,
  4: StepSummary,
}

const formEl = useTemplateRef<HTMLFormElement>('formEl')

async function onSubmit() {
  if (form.next()) return
  // Invalid: wait for Vue to render the errors, then take the user to the first one.
  await nextTick()
  formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus()
}
</script>

<template>
  <div class="page">
    <div class="card">
      <StepSidebar :current="state.step" />
      <main class="card__main">
        <form ref="formEl" class="form" novalidate @submit.prevent="onSubmit">
          <div class="form__body">
            <ThankYou v-if="state.confirmed" />
            <component :is="STEP_COMPONENTS[state.step]" v-else />
          </div>
          <FormNav v-if="!state.confirmed" />
        </form>
      </main>
    </div>
    <footer class="attribution">
      Challenge by
      <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">Frontend Mentor</a>.
      Coded by <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener">joseriosdev</a> |
      <a
        class="verse"
        href="https://www.biblegateway.com/passage/?search=Luke%2022%3A42&amp;version=ESV"
        target="_blank"
        rel="noopener"
        >Luke 22:42<span class="verse-tip">“Father, if you are willing, remove this cup from me. Nevertheless, not my will, but yours, be done.”</span></a
      >
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

// One DOM, two layouts. Mobile: header band, overlapping white box, nav bar at the bottom.
// Desktop: .card becomes the white two-column card (sidebar | form).
.page {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;

  @include mq(lg) {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 1.5rem;
    padding: 2rem;
  }
}

.card,
.card__main,
.form {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.card {
  @include mq(lg) {
    display: grid;
    flex: none;
    grid-template-columns: 17.125rem 1fr;
    column-gap: 1rem;
    width: 100%;
    max-width: 58.75rem;
    min-height: 37.5rem;
    padding: 1rem;
    border-radius: var(--radius-xl);
    background-color: var(--color-white);
    box-shadow: var(--shadow-card);
  }
}

.card__main {
  @include mq(lg) {
    padding-inline: 1.5rem;
  }
}

.form {
  @include mq(lg) {
    width: 100%;
    max-width: 28.125rem;
    margin-inline: auto;
  }
}

// Mobile: the white box that overlaps the header band.
.form__body {
  position: relative; // paint above the sidebar band
  width: calc(100% - 2rem);
  max-width: 33.75rem;
  margin: -4.5rem auto 1.5rem;
  padding: 2rem 1.5rem;
  border-radius: var(--radius-lg);
  background-color: var(--color-white);
  box-shadow: var(--shadow-card);

  @include mq(md) {
    padding: 2.5rem 3rem;
  }

  @include mq(lg) {
    flex: 1;
    width: auto;
    max-width: none;
    margin: 0 0 1.5rem;
    padding: 2.5rem 0 0;
    border-radius: 0;
    box-shadow: none;
  }
}

.attribution {
  padding: 0.75rem 1rem 1rem;
  font-size: 0.75rem;
  line-height: 1.6;
  text-align: center;
  color: var(--color-blue-950);

  a {
    color: var(--color-purple-600);
    font-weight: var(--font-medium);
  }

  @include mq(lg) {
    padding: 0;
  }
}
</style>
