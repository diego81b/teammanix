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
let upcoming: object[] = []
let mine: { answers: object[], toSend: object[] } = { answers: [], toSend: [] }
const nothingDue = () => ({ counts: { expired: 0, missing: 0, expiring: 0 }, rows: [] as object[] })
let due = nothingDue()

registerEndpoint('/api/certificates/club-summary', () => due)
registerEndpoint('/api/calendar/upcoming', () => upcoming)
registerEndpoint('/api/callups/mine', () => mine)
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
  upcoming = []
  mine = { answers: [], toSend: [] }
  due = nothingDue()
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

  it('lists the next events of a member\'s teams, each row linking to its season calendar', async () => {
    login(player)
    seasons = [{ seasonStatus: 'active' }]
    const event = { type: 'training', title: null, opponent: null, venue: null, homeAway: null }
    upcoming = [
      { ...event, id: 'e1', seasonId: 's1', teamName: 'U14', start: '2027-01-10T17:00:00.000Z', end: '2027-01-10T18:30:00.000Z' },
      { ...event, id: 'e2', seasonId: 's2', teamName: 'U16', start: '2027-01-11T17:00:00.000Z', end: '2027-01-11T18:30:00.000Z' },
    ]
    const wrapper = await home()
    const block = wrapper.get('section[aria-labelledby="next-events-title"]')
    await vi.waitFor(() => expect(block.findAll('li')).toHaveLength(2))
    const rows = block.findAll('li a')
    expect(rows.map(a => a.attributes('href'))).toEqual(['/calendar/s1', '/calendar/s2'])
    expect(rows.map(a => a.text().match(/U1[46]/)?.[0])).toEqual(['U14', 'U16'])
    expect(block.findAll('a').map(a => a.attributes('href'))).toContain('/calendar')
    expect(wrapper.text()).not.toContain('No team with a season in progress.')
    await vi.waitFor(() => expect(wrapper.get('section[aria-labelledby="waiting-title"]').text()).toContain('Nothing is waiting for you.'))
  })

  it('shows a member what is waiting above the next events, each row naming its team and opening the call-up', async () => {
    login(player)
    seasons = [{ seasonStatus: 'active' }]
    const event = { type: 'training', title: null, opponent: null, venue: null, homeAway: null, start: '2027-01-10T17:00:00.000Z', end: '2027-01-10T18:30:00.000Z' }
    mine = {
      answers: [{ ...event, id: 'e1', seasonId: 's1', teamName: 'U14', enrollmentId: 'n1' }],
      toSend: [{ ...event, id: 'e2', seasonId: 's2', teamName: 'U16', unsent: 7 }],
    }
    const wrapper = await home()
    const block = wrapper.get('section[aria-labelledby="waiting-title"]')
    await vi.waitFor(() => expect(block.findAll('li')).toHaveLength(2))
    const rows = block.findAll('li a')
    expect(rows.map(a => a.attributes('href'))).toEqual(['/events/e1/callup', '/events/e2/callup'])
    expect(rows[0]!.text()).toContain('U14')
    expect(rows[1]!.text()).toContain('U16')
    expect(rows[1]!.text()).toContain('Call-ups to send: 7')
    expect(wrapper.findAll('section').map(s => s.attributes('aria-labelledby'))).toEqual(['waiting-title', 'next-events-title'])
  })

  it('shows the empty block to an admin, who does not depend on the teams read', async () => {
    login(admin)
    useUnitStore().hasTeams = true
    seasonsStatus = 500
    const wrapper = await home()
    expect(wrapper.text()).toContain('No event planned.')
    expect(wrapper.text()).toContain('When one of your teams plans an event')
    expect(wrapper.find('section[aria-labelledby="waiting-title"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Try again')
    const certificates = wrapper.get('section[aria-labelledby="certificates-title"]').text()
    expect(certificates).toContain('No certificate to chase.')
    expect(certificates).not.toContain('Expired:')
  })

  it('shows an admin the certificate counts and people above the next events, each row linking to the person', async () => {
    login(admin)
    useUnitStore().hasTeams = true
    due = {
      counts: { expired: 2, missing: 3, expiring: 4 },
      rows: [
        { personId: 'p1', name: 'Ugo', surname: 'Neri', status: 'expired', expiry: '2026-03-01', daysLeft: -20, teams: ['U14', 'U16'] },
        { personId: 'p2', name: 'Ivo', surname: null, status: 'missing', expiry: null, daysLeft: null, teams: ['U18'] },
        { personId: 'p3', name: 'Ada', surname: 'Blu', status: 'expiring', expiry: '2027-01-20', daysLeft: 12, teams: ['U14'] },
      ],
    }
    const wrapper = await home()
    const block = wrapper.get('section[aria-labelledby="certificates-title"]')
    await vi.waitFor(() => expect(block.findAll('li a')).toHaveLength(3))
    expect(block.text()).toContain('Expired: 2')
    expect(block.text()).toContain('Missing: 3')
    expect(block.text()).toContain('Expiring: 4')
    const rows = block.findAll('li a')
    expect(rows.map(a => a.attributes('href'))).toEqual(['/people/p1', '/people/p2', '/people/p3'])
    expect(rows[0]!.text()).toContain('Ugo Neri')
    expect(rows[0]!.text()).toContain('U14, U16')
    expect(rows[0]!.text()).toContain('Expired on')
    expect(rows[0]!.text()).toContain('expired 20 days ago')
    expect(rows[1]!.text()).toContain('Missing')
    expect(rows[1]!.text()).not.toMatch(/expire|\d{4}/i)
    expect(rows[2]!.text()).toContain('Expires on')
    expect(wrapper.findAll('section').map(s => s.attributes('aria-labelledby'))).toEqual(['certificates-title', 'next-events-title'])
  })

  it('shows the error and no message when the team read fails', async () => {
    login(player)
    seasonsStatus = 500
    const wrapper = await home()
    expect(wrapper.text()).toContain('Try again')
    expect(wrapper.text()).not.toContain('No team with a season in progress.')
  })
})
