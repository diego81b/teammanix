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

    <DashboardWaitingBlock v-if="view === 'member'" />
    <DashboardCertificatesBlock v-if="view === 'admin'" />
    <DashboardFirstSteps v-if="view === 'first-steps'" />
    <p v-else-if="view === 'member-no-team'">{{ $t('home.noTeam.text') }}</p>
    <DashboardNextEventsBlock v-else-if="view !== 'loading'" />
  </div>
</template>

<script setup lang="ts">
import { homeView, memberHasTeam } from '~/utils/dashboard'

const { t } = useI18n()
useHead({ title: () => `${t('home.title')} · TeamManix` })
const session = useSessionStore()
const calendar = useCalendar()
const unit = useUnitStore()

const { data, error, reload: load } = useLoad(async () => ({
  memberTeams: session.isAdmin ? undefined : memberHasTeam(await calendar.seasons()),
}))
const view = computed(() => homeView({ admin: session.isAdmin, hasTeams: unit.hasTeams, pending: unit.pending, memberTeams: data.value?.memberTeams }))
const waiting = computed(() => view.value === 'loading' && !error.value)

onMounted(load)
</script>
