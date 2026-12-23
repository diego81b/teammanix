import { describe, expect, it } from 'vitest'
import en from '../../i18n/locales/en'
import fr from '../../i18n/locales/fr'
import it_ from '../../i18n/locales/it'
import { BOOLEAN_SETTINGS, activeSection, settingGroups, settingsSections } from '../../app/utils/club-settings'

describe('settings descriptors', () => {
  it('every boolean setting has a unique key', () => {
    const keys = BOOLEAN_SETTINGS.map(s => s.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual(['certificatesWithFile', 'blockCertificateExpired', 'warnNoCoachAvailable'])
  })
})

describe('settingGroups', () => {
  it('puts the switches under the certificates and call-ups headings, in display order', () => {
    expect(settingGroups().map(g => ({ id: g.id, keys: g.settings.map(s => s.key) }))).toEqual([
      { id: 'certificates', keys: ['certificatesWithFile'] },
      { id: 'callups', keys: ['blockCertificateExpired', 'warnNoCoachAvailable'] },
    ])
  })

  it('lists every setting once, none lost', () => {
    const grouped = settingGroups().flatMap(g => g.settings.map(s => s.key))
    expect(grouped.sort()).toEqual(BOOLEAN_SETTINGS.map(s => s.key).sort())
  })

  it('has a heading text for every section in every language', () => {
    for (const [name, locale] of Object.entries({ it: it_, en, fr })) {
      for (const { labelKey } of settingsSections(true)) {
        const text = labelKey.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], locale)
        expect(text, `${name}: ${labelKey}`).toBeTypeOf('string')
      }
    }
  })
})

describe('settingsSections', () => {
  it('lists the switch groups then the staff roles, in display order', () => {
    expect(settingsSections(true)).toEqual([
      { id: 'section-certificates', labelKey: 'settings.groups.certificates' },
      { id: 'section-callups', labelKey: 'settings.groups.callups' },
      { id: 'section-staff-roles', labelKey: 'settings.staffRoles.title' },
    ])
  })

  it('leaves out the switch groups before the settings load', () => {
    expect(settingsSections(false).map(s => s.id)).toEqual(['section-staff-roles'])
  })
})

describe('activeSection', () => {
  const ids = ['a', 'b', 'c']
  const state = (visible: string[], entire: string[], atBottom = false, clicked: string | null = null) => ({ visible, entire, atBottom, clicked })

  it.each([
    ['top of a page that does not scroll', state(ids, ids, true), 'a'],
    ['top of a long page', state(['a', 'b'], ['a']), 'a'],
    ['scrolled past the first section', state(['b', 'c'], ['b']), 'b'],
    ['bottom of a scrolled page', state(['b', 'c'], ['c'], true), 'c'],
    ['nothing observed yet', state([], []), 'a'],
  ])('%s', (_name, s, active) => {
    expect(activeSection(ids, s)).toEqual({ active, clicked: null })
  })

  it.each([
    ['entirely visible', state(['a', 'b'], ['a', 'b'], false, 'b'), 'b'],
    ['the natural choice', state(['b', 'c'], [], false, 'b'), 'b'],
    ['visible at the bottom', state(['b', 'c'], ['c'], true, 'b'), 'b'],
  ])('keeps the clicked entry while it is %s', (_name, s, active) => {
    expect(activeSection(ids, s)).toEqual({ active, clicked: active })
  })

  it('forgets the click once its section is only partly on screen', () => {
    expect(activeSection(ids, state(['a', 'b'], ['a'], false, 'b'))).toEqual({ active: 'a', clicked: null })
  })

  it('forgets the click once its section leaves the screen', () => {
    expect(activeSection(ids, state(['b', 'c'], ['b'], false, 'a'))).toEqual({ active: 'b', clicked: null })
  })
})
