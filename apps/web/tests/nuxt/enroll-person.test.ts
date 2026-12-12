import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import EnrollPerson from '../../app/components/EnrollPerson.vue'

const mounted: { unmount: () => void }[] = []

afterEach(() => {
  while (mounted.length) mounted.pop()!.unmount()
})

beforeEach(() => {
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
  registerEndpoint('/api/people', () => [{ id: 'p1', name: 'Luca', surname: 'Bianchi', email: null }])
  registerEndpoint('/api/staff-roles', () => [])
})

describe('enroll people dialog', () => {
  it('leaving the search box does not show the "choose a person" error: the list would move under the pointer and swallow the click on a result', async () => {
    mounted.push(await mountSuspended(EnrollPerson, { props: { open: true, seasonId: 's1', positions: [] } }))
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('input[type="search"]')!
    expect(search).not.toBeNull()

    search.value = 'Lu'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    search.dispatchEvent(new Event('change', { bubbles: true }))
    await flushPromises()

    expect(document.body.textContent).not.toContain('Choose a person')
  })

  it('still asks for a person when the form is submitted without one', async () => {
    mounted.push(await mountSuspended(EnrollPerson, { props: { open: true, seasonId: 's1', positions: [] } }))
    await flushPromises()
    document.body.querySelector<HTMLFormElement>('#form-enroll')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(document.body.textContent).toContain('Choose a person')
  })

  it('brings the contact hint back in the new-record branch when a phone is typed after a failed save', async () => {
    mounted.push(await mountSuspended(EnrollPerson, { props: { open: true, seasonId: 's1', positions: [] } }))
    await flushPromises()
    document.body.querySelector<HTMLButtonElement>('button[aria-pressed="false"]')!.click()
    await flushPromises()
    const name = document.body.querySelector<HTMLInputElement>('[data-person-fields] input')!
    name.value = 'Mario'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    document.body.querySelector<HTMLFormElement>('#form-enroll')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    const block = document.body.querySelector<HTMLElement>('[data-contact-hint]')!
    expect(block.textContent).toContain('Provide at least one contact')

    const phone = document.body.querySelector<HTMLInputElement>('input[type="tel"]')!
    phone.value = '3331234567'
    phone.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()

    expect(block.textContent).toContain('At least one contact is needed')
    expect(block.textContent).not.toContain('Provide at least one contact')
  })

  it('brings the contact hint back on the first character of the email without an invalid email error', async () => {
    mounted.push(await mountSuspended(EnrollPerson, { props: { open: true, seasonId: 's1', positions: [] } }))
    await flushPromises()
    document.body.querySelector<HTMLButtonElement>('button[aria-pressed="false"]')!.click()
    await flushPromises()
    const name = document.body.querySelector<HTMLInputElement>('[data-person-fields] input')!
    name.value = 'Mario'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    document.body.querySelector<HTMLFormElement>('#form-enroll')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    const block = document.body.querySelector<HTMLElement>('[data-contact-hint]')!
    expect(block.textContent).toContain('Provide at least one contact')

    const email = document.body.querySelector<HTMLInputElement>('input[type="email"]')!
    email.value = 'm'
    email.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()

    expect(block.textContent).toContain('At least one contact is needed')
    expect(document.body.textContent).not.toContain('Enter a valid email address')
  })
})
