import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import PersonPage from '../../app/pages/people/[id].vue'

mockNuxtImport('useRoute', () => () => ({ params: { id: 'p1' } }))

let mounted: { unmount: () => void } | null = null
let suspensionRequests: string[] = []

const enrollment = (id: string, seasonId: string, teamId: string, endedAt: string | null = null) => ({
  id, seasonId, season: `Season ${seasonId}`, teamId, team: `Team ${teamId}`, section: null, type: 'player', staffRole: null,
  position: null, jerseyNumber: null, status: 'available', endedAt,
})

const tree = {
  sections: [],
  teams: [
    { id: 't1', sectionId: null, name: 'Team t1', sportProfile: 'football', modulesActive: ['sanctions'], category: null, gender: null, seasons: [] },
    { id: 't2', sectionId: null, name: 'Team t2', sportProfile: 'football', modulesActive: ['attendances'], category: null, gender: null, seasons: [] },
  ],
}

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
  suspensionRequests = []
  registerEndpoint('/api/people/p1/certificates', () => ({ status: 'missing', expiry: null, certificates: [] }))
  registerEndpoint('/api/club/current/settings', () => ({ certificatesWithFile: false }))
  registerEndpoint('/api/sport-profiles', () => [])
  registerEndpoint('/api/enrollments/e1/suspensions', () => {
    suspensionRequests.push('e1')
    return { suspensions: [] }
  })
})

afterEach(() => {
  mounted?.unmount()
  mounted = null
})

async function open(enrollments: unknown[], structure: () => unknown) {
  registerEndpoint('/api/people/p1', () => ({
    id: 'p1', name: 'Anna', surname: 'Rossi', email: null, phone: null, birthDate: null, disabled: false, toComplete: false, certificate: null, enrollments,
  }))
  let structureAsked = false
  registerEndpoint('/api/structure', () => {
    structureAsked = true
    return structure()
  })
  const wrapper = await mountSuspended(PersonPage)
  await vi.waitFor(() => expect(structureAsked).toBe(true))
  await new Promise(r => setTimeout(r, 50))
  await flushPromises()
  mounted = wrapper
  return wrapper
}

const hrefs = (wrapper: Awaited<ReturnType<typeof open>>) =>
  wrapper.findAll('a').map(a => a.attributes('href')).filter(h => h?.startsWith('/suspensions/'))

describe('person detail: suspensions', () => {
  it('shows one link per season with the sanctions module, closed seasons included, and no list', async () => {
    const wrapper = await open([enrollment('e1', 's1', 't1'), enrollment('e2', 's0', 't1', '2026-06-30'), enrollment('e3', 's1', 't2')], () => tree)
    await vi.waitFor(() => expect(hrefs(wrapper)).toEqual(['/suspensions/s1', '/suspensions/s0']))
    expect(suspensionRequests).toEqual([])
  })

  it.each([
    ['the structure tree does not load', () => new Response(JSON.stringify({ code: 'ERROR' }), { status: 500 }), [enrollment('e1', 's1', 't1')]],
    ['the team has no sanctions module', () => tree, [enrollment('e3', 's1', 't2')]],
  ])('no link row when %s, and the page still renders', async (_name, structure, enrollments) => {
    const wrapper = await open(enrollments, structure)
    expect(hrefs(wrapper)).toEqual([])
    expect(wrapper.find('h1').text()).toContain('Anna')
    expect(suspensionRequests).toEqual([])
  })
})
