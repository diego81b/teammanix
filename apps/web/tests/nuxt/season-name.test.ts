import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { readBody } from 'h3'
import StructureNewSeason from '../../app/components/StructureNewSeason.vue'
import SeasonRename from '../../app/components/SeasonRename.vue'
import SeasonPage from '../../app/pages/seasons/[id]/index.vue'
import CloneWizard from '../../app/pages/seasons/[id]/new.vue'
import type { SeasonDto, TeamTree } from '../../app/types/api'

const navigateToMock = vi.hoisted(() => vi.fn())
mockNuxtImport('navigateTo', () => navigateToMock)
mockNuxtImport('useRoute', () => () => ({ params: { id: 's1' } }))

let seen: { method: string, body: unknown }[] = []
let tree: { sections: never[], teams: TeamTree[] }

const season = (status: SeasonDto['status'], league: string | null = null): SeasonDto => ({
  id: 's1', teamId: 't1', name: '2026/27', startDate: '2026-09-01', endDate: '2027-06-30', status, league,
})
const team = (seasons: SeasonDto[]): TeamTree => ({
  id: 't1', sectionId: null, name: 'U15', sportProfile: 'football', modulesActive: [], category: null, gender: null, seasons,
})

function fill(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

const wrappers: { unmount: () => void }[] = []
const track = <T extends { unmount: () => void }>(w: T): T => {
  wrappers.push(w)
  return w
}

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
})

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  seen = []
  navigateToMock.mockReset()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
  registerEndpoint('/api/seasons/s1', {
    method: 'PATCH',
    handler: async (event) => {
      seen.push({ method: event.method, body: await readBody(event).catch(() => undefined) })
      return { ...season('active'), name: 'x' }
    },
  })
  registerEndpoint('/api/structure', () => tree)
  registerEndpoint('/api/seasons/s1/roster', () => [])
  registerEndpoint('/api/sport-profiles', () => [])
})

describe('new season dialog', () => {
  async function openDialog() {
    const wrapper = track(await mountSuspended(StructureNewSeason, { props: { open: false, term: 'team', team: team([]) } }))
    await wrapper.setProps({ open: true })
    await flushPromises()
    const [start, end] = Array.from(document.body.querySelectorAll<HTMLInputElement>('input[type="date"]'))
    const name = document.body.querySelector<HTMLInputElement>('input:not([type="date"])')!
    return { start: start!, end: end!, name }
  }

  it('suggests the name from the dates, keeps a typed name, and has no league field', async () => {
    const { start, end, name } = await openDialog()
    fill(start, '2026-09-01')
    fill(end, '2027-06-30')
    await flushPromises()
    expect(name.value).toBe('2026/27')

    fill(end, '2028-06-30')
    await flushPromises()
    expect(name.value).toBe('2026/28')

    fill(name, 'Elite')
    fill(end, '2027-06-30')
    await flushPromises()
    expect(name.value).toBe('Elite')
    expect(document.body.textContent).not.toContain('League')
  })

  it('opened on a previous season proposes the next name and creates without league', async () => {
    const wrapper = track(await mountSuspended(StructureNewSeason, { props: { open: false, term: 'team', team: team([season('closed')]) } }))
    await wrapper.setProps({ open: true })
    await flushPromises()
    const name = document.body.querySelector<HTMLInputElement>('input:not([type="date"])')!
    expect(name.value).toBe('2027/28')

    registerEndpoint('/api/teams/t1/seasons', {
      method: 'POST',
      handler: async (event) => {
        seen.push({ method: event.method, body: await readBody(event) })
        return { ...season('draft'), id: 's2' }
      },
    })
    document.body.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await vi.waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ name: '2027/28', startDate: '2027-07-01', endDate: '2028-06-30' })
  })
})

describe('clone wizard', () => {
  it('proposes the next name, keeps a typed name across date changes, has no league, and posts no league', async () => {
    tree = { sections: [], teams: [team([season('active', 'Elite Group')])] }
    const row = { id: 'e1', personId: 'p1', name: 'Anna', surname: 'Rossi', type: 'player', staffRole: null, position: null, jerseyNumber: null, status: 'available', certificate: null }
    registerEndpoint('/api/seasons/s1/roster', () => [row])
    registerEndpoint('/api/seasons/s1/clone', {
      method: 'POST',
      handler: async (event) => {
        seen.push({ method: event.method, body: await readBody(event) })
        return { season: { ...season('draft'), id: 's2' }, enrollments: 1, suspensions: 0 }
      },
    })
    registerEndpoint('/api/seasons/s1/close', { method: 'POST', handler: () => season('closed') })
    const wrapper = track(await mountSuspended(CloneWizard))
    await vi.waitFor(() => expect(wrapper.text()).toContain('Anna'))
    const click = async (label: RegExp) => {
      await wrapper.findAll('button').find(b => label.test(b.text()))!.trigger('click')
      await flushPromises()
    }
    await click(/^Next$/)
    const [start, end] = wrapper.findAll<HTMLInputElement>('input[type="date"]').map(i => i.element)
    const name = wrapper.find<HTMLInputElement>('input:not([type="date"])').element
    expect(name.value).toBe('2027/28')
    expect(wrapper.text()).not.toContain('League')

    fill(end!, '2029-06-30')
    await flushPromises()
    expect(name.value).toBe('2027/29')

    fill(name, 'Elite')
    fill(start!, '2027-09-15')
    await flushPromises()
    expect(name.value).toBe('Elite')

    wrapper.find('form').element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    await click(/close and create/i)
    await vi.waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ name: 'Elite', startDate: '2027-09-15', endDate: '2029-06-30', enrollments: ['e1'], carrySuspensions: true })
  })
})

describe('season rename dialog', () => {
  const submit = async () => {
    document.body.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
  }

  it('sends only the trimmed name', async () => {
    let renamed = 0
    track(await mountSuspended(SeasonRename, { props: { open: true, season: { id: 's1', name: 'Old' }, onRenamed: () => renamed++ } }))
    await flushPromises()
    const input = document.body.querySelector<HTMLInputElement>('input')!
    expect(input.value).toBe('Old')
    fill(input, '  Third category 2026/27 ')
    await submit()
    expect(seen).toEqual([{ method: 'PATCH', body: { name: 'Third category 2026/27' } }])
    await vi.waitFor(() => expect(renamed).toBe(1))
  })

  it.each([['empty', ''], ['too long', 'x'.repeat(61)]])('a %s name shows the message and sends nothing', async (_l, bad) => {
    let renamed = 0
    track(await mountSuspended(SeasonRename, { props: { open: true, season: { id: 's1', name: 'Old' }, onRenamed: () => renamed++ } }))
    await flushPromises()
    fill(document.body.querySelector<HTMLInputElement>('input')!, bad)
    await submit()
    expect(document.body.textContent).toContain('Between 1 and 60 characters')
    expect(seen).toEqual([])
    expect(renamed).toBe(0)
  })
})

describe('season page', () => {
  it.each([
    ['draft', true],
    ['active', true],
    ['closed', false],
  ] as const)('a %s season: rename button %s, and the league never shows', async (status, button) => {
    tree = { sections: [], teams: [team([season(status, 'Elite Group')])] }
    const wrapper = track(await mountSuspended(SeasonPage))
    await flushPromises()
    expect(wrapper.text()).toContain('2026/27')
    expect(wrapper.text()).not.toContain('Elite Group')
    expect(wrapper.findAll('button').some(b => b.text() === 'Rename')).toBe(button)
  })
})

describe('season page, delete', () => {
  const deleteButton = (root: ParentNode) => Array.from(root.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Delete season')
  const confirmButton = () => Array.from(document.body.querySelectorAll('[role="dialog"] button')).find(b => b.textContent?.trim() === 'Delete season') as HTMLButtonElement | undefined

  async function openDialog() {
    tree = { sections: [], teams: [team([season('draft')])] }
    const wrapper = track(await mountSuspended(SeasonPage))
    await flushPromises()
    deleteButton(wrapper.element)!.click()
    await flushPromises()
  }

  it('asks for confirmation, deletes only on confirm and goes back to the structure', async () => {
    registerEndpoint('/api/seasons/s1', {
      method: 'DELETE',
      handler: (event) => {
        seen.push({ method: event.method, body: undefined })
        return null
      },
    })
    await openDialog()
    expect(document.body.textContent).toContain('Delete season 2026/27?')
    expect(document.body.textContent).toContain('cannot be undone')
    expect(seen.filter(c => c.method === 'DELETE')).toEqual([])
    confirmButton()!.click()
    await vi.waitFor(() => expect(navigateToMock).toHaveBeenCalledWith('/structure'))
    expect(seen.filter(c => c.method === 'DELETE')).toHaveLength(1)
  })

  it('a season in use shows the reason in the dialog, which stays open, with no navigation', async () => {
    registerEndpoint('/api/seasons/s1', {
      method: 'DELETE',
      handler: () => new Response(JSON.stringify({ message: 'in use', code: 'SEASON_IN_USE' }), { status: 409, headers: { 'content-type': 'application/json' } }),
    })
    await openDialog()
    confirmButton()!.click()
    await vi.waitFor(() => expect(document.body.querySelector('[role="dialog"]')?.textContent).toContain('cannot be deleted'))
    expect(confirmButton()).toBeDefined()
    expect(navigateToMock).not.toHaveBeenCalled()
  })

  it('a closed season has no delete button', async () => {
    tree = { sections: [], teams: [team([season('closed')])] }
    const wrapper = track(await mountSuspended(SeasonPage))
    await flushPromises()
    expect(deleteButton(wrapper.element)).toBeUndefined()
  })
})
