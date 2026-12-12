<template>
  <div class="space-y-4" data-person-fields>
    <UFormField name="name" :label="$t('person.name')" required>
      <UInput v-model="template.name" size="xl" class="w-full" autocomplete="off" />
    </UFormField>
    <UFormField name="surname" :label="$t('person.surname')" :hint="$t('common.optional')">
      <UInput v-model="template.surname" size="xl" class="w-full" autocomplete="off" />
    </UFormField>
    <UFormField name="email" :label="$t('person.email')">
      <UInput v-model="template.email" type="email" size="xl" class="w-full" autocomplete="off" />
    </UFormField>
    <UFormField name="phone" :label="$t('person.phone')">
      <UInput v-model="template.phone" type="tel" size="xl" class="w-full" autocomplete="off" />
    </UFormField>
    <div class="min-h-10" data-contact-hint>
      <UFormField name="contact" :help="$t('person.contactHelp')" :ui="{ help: 'mt-0 text-sm', error: 'mt-0 text-sm' }" />
    </div>
    <UFormField name="birthDate" :label="$t('person.birthDate')" :hint="$t('common.optional')">
      <UInput v-model="template.birthDate" type="date" size="xl" class="w-full" />
    </UFormField>
    <p class="text-sm text-muted">{{ $t('person.completeSubject') }}</p>
  </div>
</template>

<script setup lang="ts">
import type { PersonFields } from '~/utils/person'

const template = defineModel<PersonFields>({ required: true })
</script>
