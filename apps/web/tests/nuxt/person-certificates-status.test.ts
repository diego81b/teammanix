import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import PersonCertificates from '../../app/components/PersonCertificates.vue'

let mounted: { unmount: () => void } | null = null

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
  registerEndpoint('/api/club/current/settings', () => ({ certificatesWithFile: false }))
})

afterEach(() => {
  mounted?.unmount()
  mounted = null
})

async function render(status: string, certificates: unknown[]) {
  registerEndpoint('/api/people/p1/certificates', () => ({ status, expiry: certificates.length ? '2026-09-30' : null, certificates }))
  const wrapper = await mountSuspended(PersonCertificates, { props: { personId: 'p1' } })
  await flushPromises()
  mounted = wrapper
  const title = wrapper.get('#title-certificates').element
  const badge = wrapper.find('[data-certificate-badge]')
  return { wrapper, title, badge }
}

describe('certificate summary badge', () => {
  it('a missing certificate shows a warning badge with an icon on the title row', async () => {
    const { title, badge } = await render('missing', [])
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toBe('Missing')
    expect(badge.html()).toContain('warning')
    expect(badge.find('[data-slot="leadingIcon"]').exists()).toBe(true)
    expect(title.parentElement!.contains(badge.element)).toBe(true)
    expect(title.parentElement!.tagName).not.toBe('SECTION')
  })

  it('the badge shares its row with the title and is not inside a paragraph', async () => {
    const { title, badge } = await render('missing', [])
    expect(badge.element.closest('p')).toBeNull()
    expect(badge.element.parentElement).toBe(title.parentElement)
  })

  it('a valid certificate shows the valid badge on the title row and no warning', async () => {
    const { title, badge } = await render('valid', [{ id: 'c1', type: 'competitive', issueDate: '2026-01-10', expiryDate: '2026-09-30', status: 'valid', hasFile: false, fileType: null }])
    expect(badge.text()).toContain('Valid')
    expect(badge.element.parentElement).toBe(title.parentElement)
    expect(badge.html()).not.toContain('i-tm:warning')
  })

  it('an expired certificate keeps its expired state on the title row', async () => {
    const { title, badge } = await render('expired', [{ id: 'c1', type: 'competitive', issueDate: '2025-01-10', expiryDate: '2025-09-30', status: 'expired', hasFile: false, fileType: null }])
    expect(badge.text()).toContain('Expired')
    expect(badge.element.parentElement).toBe(title.parentElement)
    expect(badge.html()).not.toContain('i-tm:warning')
  })
})
