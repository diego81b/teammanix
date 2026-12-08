<template>
  <UModal v-model:open="open" :title="$t('season.renameTitle')">
    <template #body>
      <UAlert v-if="error" color="error" variant="subtle" icon="i-tm-error" :title="error" class="mb-4" />
      <UForm id="form-season-rename" :state="status" :validate="validate" :validate-on="['change']" @submit="send">
        <UFormField name="name" :label="$t('season.name')" required>
          <UInput v-model="status.name" size="xl" class="w-full" autofocus :placeholder="$t('season.nameExample')" />
        </UFormField>
      </UForm>
    </template>
    <template #footer>
      <UButton color="neutral" variant="outline" size="lg" :label="$t('common.cancel')" @click="open = false" />
      <UButton type="submit" form="form-season-rename" size="lg" :loading="submit" :label="$t('common.save')" />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

const props = defineProps<{ season: { id: string, name: string } | null }>()
const emit = defineEmits<{ renamed: [] }>()
const open = defineModel<boolean>('open', { default: false })
const { t } = useI18n()
const structure = useStructure()

const status = reactive({ name: '' })
const submit = ref(false)
const error = ref('')

watch(open, (v) => {
  error.value = ''
  if (v) status.name = props.season?.name ?? ''
}, { immediate: true })

function validate(s: typeof status): FormError[] {
  const length = s.name.trim().length
  return length < 1 || length > 60 ? [{ name: 'name', message: t('validation.length', { min: 1, max: 60 }) }] : []
}

async function send() {
  if (!props.season) return
  submit.value = true
  error.value = ''
  try {
    await structure.editSeason(props.season.id, { name: status.name.trim() })
    open.value = false
    emit('renamed')
  }
  catch (e) {
    error.value = errorText(e)
  }
  finally {
    submit.value = false
  }
}
</script>
