import { describe, expect, it } from 'vitest'
import { homeView, memberHasTeam, waitingItems } from '../../app/utils/dashboard'
import type { CallupToSend, PendingAnswer } from '../../app/types/api'

describe('homeView', () => {
  it.each([
    [true, false, false, undefined, 'first-steps'],
    [true, false, false, true, 'first-steps'],
    [true, undefined, true, undefined, 'loading'],
    [true, undefined, false, undefined, 'admin'],
    [true, true, false, false, 'admin'],
    [false, undefined, false, undefined, 'loading'],
    [false, undefined, false, true, 'member'],
    [false, undefined, false, false, 'member-no-team'],
  ])('admin %s, hasTeams %s, pending %s, memberTeams %s gives %s', (admin, hasTeams, pending, memberTeams, view) => {
    expect(homeView({ admin, hasTeams, pending, memberTeams })).toBe(view)
  })
})

describe('memberHasTeam', () => {
  it('needs a season in progress', () => {
    expect(memberHasTeam([])).toBe(false)
    expect(memberHasTeam([{ seasonStatus: 'closed' }, { seasonStatus: 'draft' }])).toBe(false)
    expect(memberHasTeam([{ seasonStatus: 'closed' }, { seasonStatus: 'active' }])).toBe(true)
  })
})

describe('waitingItems', () => {
  it('puts the answers before the call-ups to send, in API order, with distinct entries per kind of an event', () => {
    const answers = [{ id: 'e2', enrollmentId: 'n1' }, { id: 'e1', enrollmentId: 'n2' }] as PendingAnswer[]
    const toSend = [{ id: 'e3', unsent: 4 }, { id: 'e2', unsent: 1 }] as CallupToSend[]
    const items = waitingItems({ answers, toSend })
    expect(items.map(x => [x.kind, x.event.id, x.to, x.kind === 'send' ? x.event.unsent : undefined])).toEqual([
      ['answer', 'e2', '/events/e2/callup', undefined],
      ['answer', 'e1', '/events/e1/callup', undefined],
      ['send', 'e3', '/events/e3/callup', 4],
      ['send', 'e2', '/events/e2/callup', 1],
    ])
    expect(new Set(items.map(x => x['key'])).size).toBe(4)
  })
})
