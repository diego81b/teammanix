import type { RosterRow, SeasonDto, SeasonStatus } from '../types/api'
import type { VariantBadge } from './certificate'

const validDate = (iso: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const d = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso
}

export const validatePeriod = (start: string, end: string): boolean => validDate(start) && validDate(end) && end >= start

/** Same date one year later; February 29 becomes February 28. */
function aYearAfter(iso: string): string {
  const [a, m, g] = iso.split('-') as [string, string, string]
  const year = Number(a) + 1
  const d = new Date(Date.UTC(year, Number(m) - 1, Number(g)))
  return d.getUTCMonth() === Number(m) - 1 ? d.toISOString().slice(0, 10) : `${year}-${m}-28`
}

const dayAfter = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const later = (a: string, b: string): string => (a > b ? a : b)

const startProposed = (data: string): string => (data.slice(5) > '07-01' ? `${data.slice(0, 4)}-07-01` : data)

/** Name for a period: "2026/27" across two years, "2026" within one, empty when the period is invalid. */
export function suggestSeasonName(start: string, end: string): string {
  if (!validatePeriod(start, end)) return ''
  const from = start.slice(0, 4)
  const to = end.slice(0, 4)
  return from === to ? from : `${from}/${to.slice(2)}`
}

/** A name that is empty or still the previous suggestion follows the new one; a name typed by hand is kept. */
export function syncSuggestedName(s: { name: string, suggested: string, start: string, end: string }): { name: string, suggested: string } {
  const suggested = suggestSeasonName(s.start, s.end)
  return { name: s.name === '' || s.name === s.suggested ? suggested : s.name, suggested }
}

/**
 * Proposal for the next season, with the name taken from its dates.
 * The start falls on July 1 (preparation at end of August, league in mid September), unless the start
 * of the previous one was already in July or earlier. It never starts before the day after the previous one ends,
 * because the API refuses seasons of a team that overlap.
 */
export function proposeNewSeason(s: Pick<SeasonDto, 'startDate' | 'endDate'>): { name: string, startDate: string, endDate: string } {
  const startDate = later(startProposed(aYearAfter(s.startDate)), dayAfter(s.endDate))
  const endDate = aYearAfter(s.endDate)
  return { name: suggestSeasonName(startDate, endDate), startDate, endDate }
}

export const selectionInitial = (roster: readonly RosterRow[]): string[] => roster.map((r) => r.id)

export const toggleSelection = (choices: readonly string[], id: string): string[] =>
  choices.includes(id) ? choices.filter((x) => x !== id) : [...choices, id]

export function seasonStatusItem(status: SeasonStatus): VariantBadge {
  return status === 'active' ? 'success' : status === 'draft' ? 'warning' : 'neutral'
}

/** A draft season has no events or absences yet, so its calendar and team absences shortcuts stay hidden. */
export const seasonShortcuts = (status: SeasonStatus): { calendar: boolean, teamAbsences: boolean } => {
  const shown = status !== 'draft'
  return { calendar: shown, teamAbsences: shown }
}
