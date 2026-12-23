import { describe, expect, it } from 'vitest'
import { homeView, memberHasTeam } from '../../app/utils/dashboard'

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
