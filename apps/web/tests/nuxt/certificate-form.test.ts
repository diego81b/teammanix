import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import PersonCertificates from '../../app/components/PersonCertificates.vue'
import { defaultExpiry, todayIso } from '../../app/utils/certificate'

const saved = { id: 'c1', type: 'competitive', issueDate: '2026-01-10', expiryDate: '2026-09-30', status: 'valid', hasFile: false, fileType: null }

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
  registerEndpoint('/api/people/p1/certificates', () => ({ status: 'valid', expiry: '2026-09-30', certificates: [saved] }))
  registerEndpoint('/api/club/current/settings', () => ({ certificatesWithFile: false }))
})

type Certificate = typeof saved
let mounted: { unmount: () => void } | null = null
afterEach(() => {
  mounted?.unmount()
  mounted = null
})

async function open(certificate: Certificate | null) {
  const wrapper = await mountSuspended(PersonCertificates, { props: { personId: 'p1' } })
  await flushPromises()
  mounted = wrapper
  ;(wrapper.vm as unknown as { openForm: (c: Certificate | null) => void }).openForm(certificate)
  await flushPromises()
}

const field = (name: string) => document.body.querySelector<HTMLInputElement>(`#form-certificate input[name="${name}"]`)!

async function type(name: string, value: string) {
  const input = field(name)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flushPromises()
}

describe('certificate form expiry proposal', () => {
  it('a new certificate opens with today as issue date and the expiry one year later', async () => {
    await open(null)
    expect(field('issueDate').value).toBe(todayIso())
    expect(field('expiryDate').value).toBe(defaultExpiry(todayIso()))
  })

  it('changing the issue date moves the expiry while it was not edited', async () => {
    await open(null)
    await type('issueDate', '2026-03-15')
    expect(field('expiryDate').value).toBe('2027-03-15')
    await type('issueDate', '2028-02-29')
    expect(field('expiryDate').value).toBe('2029-02-28')
  })

  it('an expiry typed by hand is kept when the issue date changes', async () => {
    await open(null)
    await type('expiryDate', '2027-06-30')
    await type('issueDate', '2026-03-15')
    expect(field('expiryDate').value).toBe('2027-06-30')
  })

  it('clearing the expiry lets the next issue date propose it again', async () => {
    await open(null)
    await type('expiryDate', '2027-06-30')
    await type('expiryDate', '')
    await type('issueDate', '2026-03-15')
    expect(field('expiryDate').value).toBe('2027-03-15')
  })

  it('an existing certificate keeps its saved expiry when the issue date changes', async () => {
    await open(saved)
    expect(field('expiryDate').value).toBe('2026-09-30')
    await type('issueDate', '2026-02-01')
    expect(field('expiryDate').value).toBe('2026-09-30')
  })
})
