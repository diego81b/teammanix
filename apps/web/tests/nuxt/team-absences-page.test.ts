import { baseApiRelative } from './helpers'
import { describe, expect, it } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import TeamAbsencesPage from '../../app/pages/team-absences/[seasonId].vue'

mockNuxtImport('useRoute', () => () => ({ params: { seasonId: 's1' } }))

const membership = (role: 'admin' | 'coach') => ({
  clubId: 'c1',
  name: 'Club',
  roles: [{ role, scope: role === 'admin' ? 'club' : 'team' }],
  linkedToPerson: false,
  recordToComplete: false,
  modules: [],
})

function signIn(role: 'admin' | 'coach') {
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.set({ accessToken: 'tok', user: { id: 'u1', email: 'a@b.it', name: 'Ada', surname: 'Rossi', language: 'en' }, activeClub: null, memberships: [membership(role)] } as never)
  s.activeClubId = 'c1'
}

async function open() {
  registerEndpoint('/api/seasons/s1/absences', () => [])
  registerEndpoint('/api/calendar/teams', () => [])
  const wrapper = await mountSuspended(TeamAbsencesPage)
  await flushPromises()
  return wrapper
}

describe('team absences page: back link', () => {
  it('takes an admin to the season page', async () => {
    signIn('admin')
    const wrapper = await open()
    const link = wrapper.find('a[href="/seasons/s1"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Back to the season')
  })

  it('keeps staff who are not admins on the calendar, since they cannot open the season page', async () => {
    signIn('coach')
    const wrapper = await open()
    const link = wrapper.find('a[href="/calendar/s1"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Calendar')
    expect(wrapper.find('a[href="/seasons/s1"]').exists()).toBe(false)
  })
})
