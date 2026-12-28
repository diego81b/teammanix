<template>
  <DashboardBlock id="next-events-title" :title="$t('home.nextTitle')" :read="calendar.upcoming">
    <template #default="{ data }">
      <div class="space-y-3">
        <ul v-if="data.length" class="divide-y divide-default rounded-2xl ring ring-default">
          <li v-for="event in data" :key="event.id" class="group">
            <NuxtLink :to="calendarPath(event.seasonId)" class="block min-h-11 space-y-1 break-words p-4 hover:bg-elevated group-first:rounded-t-2xl group-last:rounded-b-2xl">
              <span class="block font-semibold">{{ eventHeading(event, key => $t(key)) }}</span>
              <span class="block text-sm text-muted">
                <span class="inline-block first-letter:uppercase">{{ formatDay(splitInstant(event.start).date, locale) }}</span>
                · {{ splitInstant(event.start).time }} - {{ splitInstant(event.end).time }}
                <template v-if="event.venue"> · {{ event.venue.name }}</template>
                <template v-if="event.homeAway"> · {{ $t(`events.homeAway.${event.homeAway}`) }}</template>
              </span>
              <span class="block text-sm text-muted">{{ $t('calendar.team', { team: event.teamName }) }}</span>
            </NuxtLink>
          </li>
        </ul>
        <template v-else>
          <p>{{ $t('home.nextEmpty') }}</p>
          <p class="text-sm text-muted">{{ $t('home.nextEmptyHint') }}</p>
        </template>
        <UButton to="/calendar" color="neutral" variant="outline" size="lg" class="min-h-11" :label="$t('home.openCalendar')" />
      </div>
    </template>
  </DashboardBlock>
</template>

<script setup lang="ts">
import { calendarPath, eventHeading } from '~/utils/calendar'
import { formatDay } from '~/utils/date'
import { splitInstant } from '~/utils/event'

const { locale } = useI18n()
const calendar = useCalendar()
</script>
