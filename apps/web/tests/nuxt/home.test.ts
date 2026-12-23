import { baseApiRelative } from './helpers'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import HomePage from '../../app/pages/index.vue'
import type { Membership } from '../../app/types/api'

const admin: Membership = {
  clubId: 'c1',
  name: 'ASD Test',
  roles: [{ role: 'admin', scope: 'club', sectionId: null, teamId: null }],
  linkedToPerson: false,
  modules: [],
  recordToComplete: false,
}
const player: Membership = { ...admin, roles: [] }

let seasons: { seasonStatus: string }[] = []
let seasonsStatus = 200

registerEndpoint('/api/calendar/next', () => '')
registerEndpoint('/api/calendar/teams', () => seasonsStatus === 200
  ? seasons
  : new Response('{}', { status: seasonsStatus, headers: { 'content-type': 'application/json' } }))

function login(m: Membership) {
  const s = useSessionStore()
  s.token = 'tok'
  s.memberships = [m]
  s.activeClubId = m.clubId
  s.verified = true
}

async function home() {
  const wrapper = await mountSuspended(HomePage)
  await vi.waitFor(() => expect(wrapper.find('[role=status]').exists()).toBe(false))
  return wrapper
}

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  useSessionStore().clear()
  useUnitStore().hasTeams = undefined
  seasons = []
  seasonsStatus = 200
})

describe('home', () => {
  it('shows the first steps to an admin of a club with no teams', async () => {
    login(admin)
    useUnitStore().hasTeams = false
    const wrapper = await home()
    const steps = wrapper.get('section[aria-labelledby="first-steps-title"]')
    expect(steps.findAll('a').map(a => a.attributes('href'))).toEqual(['/structure', '/invitations'])
    expect(steps.findAll('li').map(li => li.attributes('aria-disabled'))).toEqual([undefined, 'true', undefined])
    expect(wrapper.text()).not.toContain('Next event')
  })

  it('tells a member with only a closed season that no team has a season in progress, with no card', async () => {
    login(player)
    seasons = [{ seasonStatus: 'closed' }]
    const wrapper = await home()
    expect(wrapper.text()).toContain('No team with a season in progress.')
    expect(wrapper.text()).not.toContain('Next event')
  })

  it('shows the next event card to a member with a season in progress', async () => {
    login(player)
    seasons = [{ seasonStatus: 'active' }]
    const wrapper = await home()
    expect(wrapper.text()).toContain('Next event')
    expect(wrapper.text()).not.toContain('No team with a season in progress.')
  })

  it('shows the error and no message when the team read fails', async () => {
    login(player)
    seasonsStatus = 500
    const wrapper = await home()
    expect(wrapper.text()).toContain('Try again')
    expect(wrapper.text()).not.toContain('No team with a season in progress.')
  })
})
