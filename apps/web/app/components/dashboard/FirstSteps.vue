<template>
  <section class="space-y-4" aria-labelledby="first-steps-title">
    <div class="space-y-1">
      <h2 id="first-steps-title" class="tm-section-title">{{ $t('home.firstSteps.title') }}</h2>
      <p class="text-muted">{{ $t('home.firstSteps.text') }}</p>
    </div>
    <ol class="space-y-3">
      <li
        v-for="(step, index) in steps"
        :key="step.key"
        class="flex items-start gap-3 rounded-lg border border-default bg-elevated p-4"
        :aria-disabled="step.to ? undefined : 'true'"
      >
        <span class="flex size-8 shrink-0 items-center justify-center rounded-full border border-default text-sm font-semibold" aria-hidden="true">{{ index + 1 }}</span>
        <div class="min-w-0 flex-1 space-y-2">
          <h3 class="font-semibold" :class="{ 'text-muted': !step.to }">{{ $t(`home.firstSteps.${step.key}.title`) }}</h3>
          <p :class="{ 'text-muted': !step.to }">{{ $t(`home.firstSteps.${step.key}.text`) }}</p>
          <UButton
            v-if="step.to"
            :to="step.to"
            :color="step.key === 'team' ? 'primary' : 'neutral'"
            :variant="step.key === 'team' ? 'solid' : 'outline'"
            size="lg"
            class="min-h-11"
            :label="$t(`home.firstSteps.${step.key}.action`)"
          />
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { firstSteps } from '~/utils/dashboard'

const steps = firstSteps()
</script>
