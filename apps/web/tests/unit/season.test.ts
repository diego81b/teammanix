import { describe, expect, it } from 'vitest'
import { toggleSelection, proposeNewSeason, selectionInitial, seasonShortcuts, seasonStatusItem, suggestSeasonName, syncSuggestedName, validatePeriod } from '../../app/utils/season'
import it_ from '../../i18n/locales/it'
import en from '../../i18n/locales/en'
import fr from '../../i18n/locales/fr'
import type { RosterRow, SeasonDto } from '../../app/types/api'

const st = (o: Partial<SeasonDto> = {}): SeasonDto => ({
  id: 's', teamId: 'q', name: '2025/2026', startDate: '2025-09-01', endDate: '2026-06-30', status: 'active', league: null, ...o,
})
const row = (id: string): RosterRow => ({
  id, personId: 'p' + id, name: 'N', surname: 'C', type: 'player', staffRole: null, position: null,
  jerseyNumber: null, status: 'available', certificate: null,
})

describe('proposeNewSeason', () => {
  it('advances name and end by one year, the start is on 1 July: preparation begins before the league', () => {
    expect(proposeNewSeason(st())).toEqual({ name: '2026/27', startDate: '2026-07-01', endDate: '2027-06-30' })
  })
  it('a start already in July or earlier keeps the same date, one year later', () => {
    expect(proposeNewSeason(st({ startDate: '2025-07-01' })).startDate).toBe('2026-07-01')
    expect(proposeNewSeason(st({ startDate: '2025-01-10', endDate: '2025-12-31' })).startDate).toBe('2026-01-10')
  })
  it('a previous season ending after 1 July starts the day after it ends, so the proposal does not overlap it', () => {
    expect(proposeNewSeason(st({ startDate: '2026-09-01', endDate: '2027-07-15' }))).toEqual({
      name: '2027/28', startDate: '2027-07-16', endDate: '2028-07-15',
    })
  })
  it('the day after an end date rolls over month, year and leap day', () => {
    expect(proposeNewSeason(st({ endDate: '2027-12-31' })).startDate).toBe('2028-01-01')
    expect(proposeNewSeason(st({ endDate: '2028-02-29' })).startDate).toBe('2028-03-01')
  })
  it('the name comes from the new dates, whatever the previous name was', () => {
    expect(proposeNewSeason(st({ name: '2026/27', startDate: '2026-09-01', endDate: '2027-06-30' })).name).toBe('2027/28')
    expect(proposeNewSeason(st({ name: 'Estate' })).name).toBe('2026/27')
  })
  it('29 February becomes 28 February', () => {
    expect(proposeNewSeason(st({ endDate: '2028-02-29' })).endDate).toBe('2029-02-28')
  })
})

describe('suggestSeasonName', () => {
  it.each([
    ['2026-09-01', '2027-06-30', '2026/27'],
    ['2026-01-10', '2026-12-31', '2026'],
    ['2099-09-01', '2100-06-30', '2099/00'],
    ['2026-09-02', '2026-09-01', ''],
    ['', '2027-06-30', ''],
    ['2026-02-30', '2027-06-30', ''],
  ])('%s to %s gives "%s"', (start, end, name) => expect(suggestSeasonName(start, end)).toBe(name))
})

describe('syncSuggestedName', () => {
  const dates = { start: '2026-09-01', end: '2027-06-30' }
  it('an empty name and a still-suggested name follow the new suggestion', () => {
    expect(syncSuggestedName({ name: '', suggested: '', ...dates })).toEqual({ name: '2026/27', suggested: '2026/27' })
    expect(syncSuggestedName({ name: '2025/26', suggested: '2025/26', ...dates })).toEqual({ name: '2026/27', suggested: '2026/27' })
  })
  it('a name typed by hand is kept', () => {
    expect(syncSuggestedName({ name: 'Elite', suggested: '2025/26', ...dates })).toEqual({ name: 'Elite', suggested: '2026/27' })
  })
  it('an invalid period empties a suggested name', () => {
    expect(syncSuggestedName({ name: '2026/27', suggested: '2026/27', start: '2026-09-01', end: '' })).toEqual({ name: '', suggested: '' })
  })
})

describe('season name example', () => {
  it.each([['it', it_], ['en', en], ['fr', fr]])('%s uses the short format', (_l, messages) => {
    expect(messages.season.nameExample).toBe('2026/27')
  })
})

describe('validatePeriod', () => {
  it('end equal to or after the start', () => {
    expect(validatePeriod('2026-09-01', '2027-06-30')).toBe(true)
    expect(validatePeriod('2026-09-01', '2026-09-01')).toBe(true)
  })
  it('end before the start', () => expect(validatePeriod('2026-09-02', '2026-09-01')).toBe(false))
  it('invalid dates', () => {
    expect(validatePeriod('', '2026-09-01')).toBe(false)
    expect(validatePeriod('2026-02-30', '2026-09-01')).toBe(false)
  })
})

describe('selection for cloning', () => {
  it('starts with all selected', () => expect(selectionInitial([row('1'), row('2')])).toEqual(['1', '2']))
  it('toggles an item', () => {
    expect(toggleSelection(['1', '2'], '1')).toEqual(['2'])
    expect(toggleSelection(['2'], '1')).toEqual(['2', '1'])
  })
})

describe('seasonStatusItem', () => {
  it('maps the status to a badge variant', () => {
    expect(seasonStatusItem('active')).toBe('success')
    expect(seasonStatusItem('draft')).toBe('warning')
    expect(seasonStatusItem('closed')).toBe('neutral')
  })
})

describe('seasonShortcuts', () => {
  it('shows no shortcut on a draft season, which has no events or absences', () => {
    expect(seasonShortcuts('draft')).toEqual({ calendar: false, teamAbsences: false })
  })
  it('shows both shortcuts on an active season', () => {
    expect(seasonShortcuts('active')).toEqual({ calendar: true, teamAbsences: true })
  })
  it('keeps both shortcuts on a closed season to read the history', () => {
    expect(seasonShortcuts('closed')).toEqual({ calendar: true, teamAbsences: true })
  })
})
