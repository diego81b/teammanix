import type { ClubSettings } from '../types/api'

type BooleanKey = {
  [K in keyof ClubSettings]: ClubSettings[K] extends boolean ? K : never
}[keyof ClubSettings]

export type SettingGroupId = 'certificates' | 'callups'

export interface BooleanSetting {
  key: BooleanKey
  /** Heading the switch sits under (`settings.groups.<group>`). */
  group: SettingGroupId
}

/**
 * Boolean club settings, in display order. The page renders one switch per entry with the texts
 * `settings.<key>.label` and `settings.<key>.text`: a setting added by another slice needs only an entry here and the texts.
 */
export const BOOLEAN_SETTINGS: readonly BooleanSetting[] = [
  { key: 'certificatesWithFile', group: 'certificates' },
  { key: 'blockCertificateExpired', group: 'callups' },
  { key: 'warnNoCoachAvailable', group: 'callups' },
]

/** The switches under their headings, headings and switches in display order. */
export function settingGroups(): { id: SettingGroupId, settings: BooleanSetting[] }[] {
  const ids = [...new Set(BOOLEAN_SETTINGS.map(s => s.group))]
  return ids.map(id => ({ id, settings: BOOLEAN_SETTINGS.filter(s => s.group === id) }))
}

export interface SettingsSection {
  id: string
  labelKey: string
}

export function settingsSections(loaded: boolean): SettingsSection[] {
  const groups = loaded ? settingGroups() : []
  return [
    ...groups.map(g => ({ id: `section-${g.id}`, labelKey: `settings.groups.${g.id}` })),
    { id: 'section-staff-roles', labelKey: 'settings.staffRoles.title' },
  ]
}

export interface SectionsOnScreen {
  visible: readonly string[]
  entire: readonly string[]
  atBottom: boolean
  clicked: string | null
}

export function activeSection(ids: readonly string[], { visible, entire, atBottom, clicked }: SectionsOnScreen): { active: string | null, clicked: string | null } {
  const first = ids[0] ?? null
  const scrolledToEnd = atBottom && first !== null && !entire.includes(first)
  const natural = (scrolledToEnd ? ids.at(-1) : ids.find(id => visible.includes(id))) ?? first
  // A section too low to reach the top would otherwise lose the mark right after the click.
  const keep = clicked !== null && visible.includes(clicked) && (entire.includes(clicked) || natural === clicked || atBottom)
  return keep ? { active: clicked, clicked } : { active: natural, clicked: null }
}
