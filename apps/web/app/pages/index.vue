<template>
  <div class="tm-page">
    <div class="space-y-1">
      <h1>{{ $t('home.greeting', { name: session.user?.name ?? '' }) }}</h1>
      <p class="text-muted">{{ session.active?.name }}</p>
    </div>

    <UAlert v-if="error && view !== 'first-steps'" color="error" variant="subtle" icon="i-tm-error" :title="error">
      <template #actions>
        <UButton color="neutral" variant="outline" :label="$t('common.retry')" @click="load" />
      </template>
    </UAlert>
    <p v-if="waiting" class="text-sm text-muted" role="status">{{ $t('common.loading') }}</p>

    <DashboardFirstSteps v-if="view === 'first-steps'" />
    <p v-else-if="view === 'member-no-team'">{{ $t('home.noTeam.text') }}</p>
    <UCard v-else-if="loaded && view !== 'loading'" :ui="{ root: 'rounded-2xl' }">
      <div class="flex items-start gap-3">
        <UIcon :name="next ? 'i-tm-calendar' : 'i-tm-calendar-x'" class="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
        <div class="min-w-0 flex-1 space-y-2">
          <h2 class="font-semibold">{{ $t('home.nextTitle') }}</h2>
          <template v-if="next">
            <p class="text-lg font-semibold">{{ heading }}</p>
            <p class="text-sm text-muted">
              <span class="first-letter:uppercase">{{ formatDay(splitInstant(next.start).date, locale) }}</span>
              · {{ splitInstant(next.start).time }} - {{ splitInstant(next.end).time }}
              <template v-if="next.venue"> · {{ next.venue.name }}</template>
              <template v-if="next.homeAway"> · {{ $t(`events.homeAway.${next.homeAway}`) }}</template>
            </p>
            <p class="text-sm text-muted">{{ $t('calendar.team', { team: next.teamName }) }}</p>
          </template>
          <template v-else>
            <p>{{ $t('home.nextEmpty') }}</p>
            <p class="text-sm text-muted">{{ $t('home.nextEmptyHint') }}</p>
          </template>
          <UButton to="/calendar" color="neutral" variant="outline" size="lg" class="min-h-11" :label="$t('home.openCalendar')" />
        </div>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import type { CalendarEntryDto } from '~/types/api'
import { eventHeading } from '~/utils/calendar'
import { homeView, memberHasTeam } from '~/utils/dashboard'
import { formatDay } from '~/utils/date'
import { splitInstant } from '~/utils/event'

const { t, locale } = useI18n()
useHead({ title: () => `${t('home.title')} · TeamManix` })
const session = useSessionStore()
const calendar = useCalendar()
const unit = useUnitStore()

const { data, loading, error, reload: load } = useLoad(async () => {
  if (session.isAdmin) return { next: await calendar.next() }
  const memberTeams = memberHasTeam(await calendar.seasons())
  return { memberTeams, next: memberTeams ? await calendar.next() : null }
})
const view = computed(() => homeView({ admin: session.isAdmin, hasTeams: unit.hasTeams, pending: unit.pending, memberTeams: data.value?.memberTeams }))
const loaded = computed(() => data.value !== null)
const waiting = computed(() => view.value !== 'first-steps' && ((loading.value && !loaded.value) || (view.value === 'loading' && !error.value)))
const next = computed<CalendarEntryDto | null>(() => data.value?.next ?? null)
const heading = computed(() => (next.value ? eventHeading(next.value, key => t(key)) : ''))

onMounted(load)
</script>
