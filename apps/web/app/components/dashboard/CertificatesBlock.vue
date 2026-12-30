<template>
  <DashboardBlock id="certificates-title" :title="$t('home.certificates.title')" :read="certificates.clubSummary">
    <template #default="{ data }">
      <template v-if="data.rows.length">
        <p class="flex flex-wrap gap-x-4 gap-y-1 font-semibold">
          <span v-for="status in STATUSES" :key="status">{{ $t(`home.certificates.counts.${status}`, { n: data.counts[status] }) }}</span>
        </p>
        <ul class="divide-y divide-default rounded-2xl ring ring-default">
          <li v-for="row in data.rows" :key="row.personId" class="group">
            <NuxtLink :to="`/people/${row.personId}`" class="flex min-h-11 items-start justify-between gap-3 p-4 hover:bg-elevated group-first:rounded-t-2xl group-last:rounded-b-2xl">
              <span class="min-w-0 space-y-1 break-words">
                <span class="block font-semibold">{{ fullName(row) }}</span>
                <span class="block text-sm text-muted">{{ row.teams.join(', ') }}</span>
                <span v-if="row.expiry !== null && row.daysLeft !== null" class="block text-sm text-muted">
                  {{ $t(row.status === 'expired' ? 'certificatesDue.expiredOn' : 'certificatesDue.expiresOn', { date: formatDate(row.expiry, locale) }) }}
                  · {{ when(row.daysLeft) }}
                </span>
              </span>
              <CertificateBadge :summary="{ status: row.status, expiry: null }" />
            </NuxtLink>
          </li>
        </ul>
      </template>
      <p v-else>{{ $t('home.certificates.empty') }}</p>
    </template>
  </DashboardBlock>
</template>

<script setup lang="ts">
import { dueText } from '~/utils/certificate'
import { formatDate } from '~/utils/date'
import { fullName } from '~/utils/roster'

const STATUSES = ['expired', 'missing', 'expiring'] as const

const { t, locale } = useI18n()
const certificates = useCertificates()

const when = (daysLeft: number) => {
  const { key, count } = dueText(daysLeft)
  return t(`certificatesDue.when.${key}`, { count })
}
</script>
