import { baseApiRelative, inSetup } from './helpers'
import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { readBody } from 'h3'
import { useClubProfile } from '../../app/composables/useClubProfile'
import { ApiError } from '../../app/composables/useApi'
import ClubPage from '../../app/pages/club/index.vue'

let seen: { method: string, body: unknown }[] = []

function endpoint(respond: () => Response) {
  registerEndpoint('/api/club/current', {
    method: 'PATCH',
    handler: async (event) => {
      seen.push({ method: event.method, body: await readBody(event).catch(() => undefined) })
      return respond()
    },
  })
}

const ok = (name: string) => () =>
  new Response(JSON.stringify({ id: 'c1', name }), { status: 200, headers: { 'content-type': 'application/json' } })

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  seen = []
  const s = useSessionStore()
  s.set({
    accessToken: 'tok',
    user: { id: 'u1', email: 'a@b.it', name: 'Ada', surname: 'Rossi', language: 'en' },
    activeClub: null,
    memberships: [{ clubId: 'c1', name: 'Old Club', roles: [{ role: 'admin', scope: 'club' }], linkedToPerson: false, recordToComplete: false, modules: [] }],
  } as never)
  s.activeClubId = 'c1'
})

describe('useClubProfile.rename', () => {
  it('sends a PATCH with the trimmed name as the only body field', async () => {
    endpoint(ok('New Club'))
    const profile = await inSetup(() => useClubProfile())
    await profile.rename('  New Club  ')
    expect(seen).toEqual([{ method: 'PATCH', body: { name: 'New Club' } }])
  })

  it('an error response comes back with its code', async () => {
    endpoint(() => new Response(JSON.stringify({ message: 'forbidden', code: 'FORBIDDEN' }), { status: 403, headers: { 'content-type': 'application/json' } }))
    const profile = await inSetup(() => useClubProfile())
    const e = await profile.rename('New Club').catch(x => x)
    expect(e).toBeInstanceOf(ApiError)
    expect([e.status, e.code]).toEqual([403, 'FORBIDDEN'])
  })
})

describe('club profile page', () => {
  it('an invalid name shows the validation message, sends nothing and keeps the shown name', async () => {
    endpoint(ok('X'))
    const wrapper = await mountSuspended(ClubPage)
    await flushPromises()
    const input = wrapper.find('input')
    expect(input.element.value).toBe('Old Club')
    for (const bad of ['', '   ', 'A']) {
      await input.setValue(bad)
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(wrapper.text()).toContain('The name must be between 2 and 200 characters')
    }
    expect(seen).toEqual([])
    expect(useSessionStore().active?.name).toBe('Old Club')
  })

  it('a valid name is sent trimmed and the session shows the saved name', async () => {
    endpoint(ok('New Club'))
    const wrapper = await mountSuspended(ClubPage)
    await flushPromises()
    await wrapper.find('input').setValue('  New Club ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(seen).toEqual([{ method: 'PATCH', body: { name: 'New Club' } }])
    expect(useSessionStore().active?.name).toBe('New Club')
  })
})
