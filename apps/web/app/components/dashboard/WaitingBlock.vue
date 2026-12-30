<template>
  <DashboardBlock id="waiting-title" :title="$t('home.waiting.title')" :read="callups.mine">
    <template #default="{ data }">
      <ul v-if="data.answers.length || data.toSend.length" class="divide-y divide-default rounded-2xl ring ring-default">
        <li v-for="item in waitingItems(data)" :key="item.key" class="group">
          <NuxtLink :to="item.to" class="block min-h-11 space-y-1 break-words p-4 hover:bg-elevated group-first:rounded-t-2xl group-last:rounded-b-2xl">
            <span class="block font-semibold">{{ eventHeading(item.event, key => $t(key)) }}</span>
            <span class="block text-sm text-muted">
              <span class="inline-block first-letter:uppercase">{{ formatDay(splitInstant(item.event.start).date, locale) }}</span>
              · {{ splitInstant(item.event.start).time }} - {{ splitInstant(item.event.end).time }}
              <template v-if="item.event.venue"> · {{ item.event.venue.name }}</template>
              <template v-if="item.event.homeAway"> · {{ $t(`events.homeAway.${item.event.homeAway}`) }}</template>
            </span>
            <span class="block text-sm text-muted">{{ $t('calendar.team', { team: item.event.teamName }) }}</span>
            <span class="block">{{ item.kind === 'send' ? $t('home.waiting.send', { n: item.event.unsent }) : $t('home.waiting.answer') }}</span>
          </NuxtLink>
        </li>
      </ul>
      <p v-else>{{ $t('home.waiting.empty') }}</p>
    </template>
  </DashboardBlock>
</template>

<script setup lang="ts">
import { eventHeading } from '~/utils/calendar'
import { waitingItems } from '~/utils/dashboard'
import { formatDay } from '~/utils/date'
import { splitInstant } from '~/utils/event'

const { locale } = useI18n()
const callups = useCallups()
</script>
