<template>
  <span v-if="summary" data-certificate-badge class="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <UBadge :color="color" :icon="summary.status === 'missing' ? 'i-tm-warning' : undefined" variant="subtle" :label="$t(`status.certificate.${summary.status}`)" />
    <span v-if="summary.expiry" class="text-xs text-muted">{{ formatDate(summary.expiry, locale) }}</span>
  </span>
  <span v-else class="text-muted" :aria-label="$t('certificate.notExpected')">-</span>
</template>

<script setup lang="ts">
import type { SummaryCertificate } from '~/types/api'
import { variantCertificate } from '~/utils/certificate'
import { formatDate } from '~/utils/date'

const props = defineProps<{ summary: SummaryCertificate | null }>()
const { locale } = useI18n()
const color = computed(() => props.summary?.status === 'missing' ? 'warning' : variantCertificate(props.summary?.status ?? 'missing'))
</script>
