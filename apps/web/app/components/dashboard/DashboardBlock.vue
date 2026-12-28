<template>
  <section :aria-labelledby="id" class="space-y-3">
    <h2 :id="id" class="tm-section-title">{{ title }}</h2>
    <UAlert v-if="error" color="error" variant="subtle" icon="i-tm-error" :title="error">
      <template #actions>
        <UButton color="neutral" variant="outline" class="min-h-11" :loading="loading" :label="$t('common.retry')" @click="reload" />
      </template>
    </UAlert>
    <p v-else-if="data === null" class="text-sm text-muted" role="status">{{ $t('common.loading') }}</p>
    <slot v-else :data="data" />
  </section>
</template>

<script setup lang="ts" generic="T">
const props = defineProps<{ id: string, title: string, read: () => Promise<T> }>()
const { data, loading, error, reload } = useLoad(() => props.read())

onMounted(reload)
</script>
