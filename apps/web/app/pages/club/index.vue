<template>
  <div class="tm-page tm-page--narrow">
    <div class="space-y-1">
      <h1>{{ $t('clubProfile.title') }}</h1>
      <p class="text-muted">{{ $t('clubProfile.text') }}</p>
    </div>

    <UAlert v-if="error" color="error" variant="subtle" icon="i-tm-error" :title="error" />

    <UForm :state="status" :validate="validate" :validate-on="['change']" class="space-y-5" @submit="send">
      <UFormField name="name" :label="$t('clubProfile.name')" required>
        <UInput v-model="status.name" size="xl" class="w-full" />
      </UFormField>
      <UButton type="submit" size="xl" :loading="submit" :label="$t('clubProfile.save')" />
    </UForm>
  </div>
</template>

<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import { clubNameValid } from '~/utils/club'

const { t } = useI18n()
useHead({ title: () => `${t('clubProfile.title')} · TeamManix` })

const session = useSessionStore()
const profile = useClubProfile()
const toast = useToast()
const status = reactive({ name: session.active?.name ?? '' })
const submit = ref(false)
const error = ref('')

function validate(s: typeof status): FormError[] {
  return clubNameValid(s.name) ? [] : [{ name: 'name', message: t('newClub.nameLength') }]
}

async function send() {
  submit.value = true
  error.value = ''
  try {
    const club = await profile.rename(status.name)
    session.setClubName(club)
    status.name = club.name
    toast.add({ title: t('clubProfile.saved'), color: 'success' })
  }
  catch (e) {
    error.value = errorText(e)
  }
  finally {
    submit.value = false
  }
}
</script>
