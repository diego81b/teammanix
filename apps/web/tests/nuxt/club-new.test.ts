import { baseApiRelative } from './helpers'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { readBody } from 'h3'
import NewClubPage from '../../app/pages/club/new.vue'

const navigateToMock = vi.hoisted(() => vi.fn())
mockNuxtImport('navigateTo', () => navigateToMock)

let seen: unknown[] = []

function endpoint(respond: () => Response) {
  registerEndpoint('/api/club', {
    method: 'POST',
    handler: async (event) => {
      seen.push(await readBody(event).catch(() => undefined))
      return respond()
    },
  })
}

const session = {
  accessToken: 'tok2',
  user: { id: 'u1', email: 'a@b.it', name: 'Ada', surname: 'Rossi', language: 'en' },
  activeClub: 'c9',
  memberships: [{ clubId: 'c9', name: 'New Club', roles: [{ role: 'admin', scope: 'club' }], linkedToPerson: false, recordToComplete: false, modules: [] }],
}

const created = () => new Response(JSON.stringify(session), { status: 201, headers: { 'content-type': 'application/json' } })

async function submit() {
  const wrapper = await mountSuspended(NewClubPage)
  await flushPromises()
  await wrapper.find('input[type="text"], input:not([type])').setValue('New Club')
  await wrapper.find('button[role="checkbox"], input[type="checkbox"]').trigger('click')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  navigateToMock.mockReset()
  seen = []
  useSessionStore().set({ accessToken: 'tok', user: session.user, activeClub: null, memberships: [] } as never)
})

describe('club creation page', () => {
  it('a successful creation sends the admin to the settings page', async () => {
    endpoint(created)
    await submit()
    expect(seen).toEqual([{ name: 'New Club', acceptDpa: true }])
    expect(navigateToMock).toHaveBeenCalledTimes(1)
    expect(navigateToMock).toHaveBeenCalledWith('/settings')
  })

  it('a failed creation stays on the form and shows the error', async () => {
    endpoint(() => new Response(JSON.stringify({ message: 'bad', code: 'INVALID_DATA' }), { status: 400, headers: { 'content-type': 'application/json' } }))
    const wrapper = await submit()
    expect(seen).toHaveLength(1)
    expect(navigateToMock).not.toHaveBeenCalled()
    expect(wrapper.find('form').exists()).toBe(true)
    expect(wrapper.text()).toContain('Check the data you entered and try again.')
  })
})
