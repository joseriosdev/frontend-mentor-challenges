<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import thankYouIcon from '@/assets/images/icon-thank-you.svg'

const heading = useTemplateRef<HTMLHeadingElement>('heading')

// Always reached by a click on "Confirm": move focus so the result is announced.
onMounted(() => heading.value?.focus())
</script>

<template>
  <section class="thank-you">
    <img class="thank-you__icon" :src="thankYouIcon" alt="" width="80" height="80" />
    <h1 ref="heading" class="thank-you__title" tabindex="-1">Thank you!</h1>
    <p class="thank-you__text">
      Thanks for confirming your subscription! We hope you have fun using our platform. If you ever
      need support, please feel free to email us at
      <a href="mailto:support@loremgaming.com">support@loremgaming.com</a>.
    </p>
  </section>
</template>

<style scoped lang="scss">
@use '@/styles/abstracts' as *;

.thank-you {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-block: 3rem;
  text-align: center;

  @include mq(lg) {
    justify-content: center;
    height: 100%;
    padding-block: 0;
  }
}

.thank-you__icon {
  width: 3.5rem;
  margin-bottom: 1.5rem;

  @include mq(md) {
    width: 5rem;
    margin-bottom: 2rem;
  }
}

.thank-you__title {
  margin-bottom: 0.75rem;
  font-size: 1.5rem;
  font-weight: var(--font-bold);
  line-height: 1.2;

  &:focus {
    outline: none;
  }

  @include mq(md) {
    margin-bottom: 1rem;
    font-size: 2rem;
  }
}

.thank-you__text {
  line-height: 1.56;
  color: var(--color-grey-500);

  a {
    color: inherit;
    text-decoration: none;

    @include hover {
      text-decoration: underline;
    }

    &:focus-visible {
      @include focus-ring;
    }
  }
}
</style>
