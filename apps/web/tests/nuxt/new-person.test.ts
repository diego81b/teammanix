import { baseApiRelative } from './helpers'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import NewPerson from '../../app/components/NewPerson.vue'
import itMessages from '../../i18n/locales/it'
import en from '../../i18n/locales/en'
import fr from '../../i18n/locales/fr'

beforeEach(async () => {
  await useNuxtApp().$i18n.setLocale('en')
  baseApiRelative()
  localStorage.clear()
  const s = useSessionStore()
  s.clear()
  s.token = 'tok'
})

const mounted: { unmount: () => void }[] = []
const mountDialog = async () => {
  const wrapper = await mountSuspended(NewPerson, { props: { open: true } })
  mounted.push(wrapper)
  return wrapper
}

afterEach(() => {
  while (mounted.length) mounted.pop()!.unmount()
})

const hint = () => document.body.querySelector<HTMLElement>('[data-contact-hint]')!
const fieldsRoot = () => document.body.querySelector<HTMLElement>('[data-person-fields]')!

const typeInto = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const submitForm = () => document.body.querySelector<HTMLFormElement>('#form-person')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

describe('new person dialog', () => {
  it('stacks every field in one column, with no grid', async () => {
    await mountDialog()
    await flushPromises()
    const root = fieldsRoot()
    expect(root.querySelector('[class*="grid-cols"]')).toBeNull()
    const inputs = [...root.querySelectorAll('input')]
    expect(inputs).toHaveLength(5)
    const rows = inputs.map(i => [...root.children].indexOf(i.closest('[data-person-fields] > *')!))
    expect(rows).toEqual([0, 1, 2, 3, 5])
  })

  it('puts the contact hint in its own block under the email and phone fields', async () => {
    await mountDialog()
    await flushPromises()
    const root = fieldsRoot()
    const children = [...root.children]
    const block = hint()
    expect(children.indexOf(block)).toBe(4)
    expect(block.textContent).toContain(en.person.contactHelp)
    expect(block.className).toContain('min-h-10')
    expect(root.querySelector('input[type="email"]')!.closest('[data-person-fields] > *')!.textContent).not.toContain(en.person.contactHelp)
  })

  it.each([['it', itMessages], ['en', en], ['fr', fr]] as const)('shows the hint, then the error, in %s', async (code, messages) => {
    await useNuxtApp().$i18n.setLocale(code)
    await mountDialog()
    await flushPromises()
    expect(hint().textContent).toContain(messages.person.contactHelp)
    expect(hint().textContent).not.toContain(messages.person.contactRequired)
    typeInto(fieldsRoot().querySelector<HTMLInputElement>('input')!, 'Mario')
    await flushPromises()
    submitForm()
    await flushPromises()
    expect(hint().textContent).toContain(messages.person.contactRequired)
    expect(hint().textContent).not.toContain(messages.person.contactHelp)
  })

  it.each([['input[type="email"]', 'mario@example.com'], ['input[type="tel"]', '3331234567']])('brings the hint back when %s is filled after a failed save', async (selector, value) => {
    await mountDialog()
    await flushPromises()
    typeInto(fieldsRoot().querySelector<HTMLInputElement>('input')!, 'Mario')
    await flushPromises()
    const before = [...fieldsRoot().children].map(c => c.tagName + c.className)
    submitForm()
    await flushPromises()
    expect(hint().textContent).toContain(en.person.contactRequired)

    typeInto(fieldsRoot().querySelector<HTMLInputElement>(selector)!, value)
    await flushPromises()

    expect(hint().textContent).toContain(en.person.contactHelp)
    expect(hint().textContent).not.toContain(en.person.contactRequired)
    expect([...fieldsRoot().children].map(c => c.tagName + c.className)).toEqual(before)
  })

  it('brings the hint back on the first character of the email without an invalid email error on the half-typed value', async () => {
    await mountDialog()
    await flushPromises()
    typeInto(fieldsRoot().querySelector<HTMLInputElement>('input')!, 'Mario')
    await flushPromises()
    submitForm()
    await flushPromises()
    expect(hint().textContent).toContain(en.person.contactRequired)

    typeInto(fieldsRoot().querySelector<HTMLInputElement>('input[type="email"]')!, 'm')
    await flushPromises()

    expect(hint().textContent).toContain(en.person.contactHelp)
    expect(document.body.textContent).not.toContain('Enter a valid email address')
  })

  it('replaces the hint with the error when saved without contacts and keeps the form open', async () => {
    await mountDialog()
    await flushPromises()
    const name = fieldsRoot().querySelector<HTMLInputElement>('input')!
    name.value = 'Mario'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    const before = [...fieldsRoot().children].map(c => c.tagName + c.className)

    document.body.querySelector<HTMLFormElement>('#form-person')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(hint().textContent).toContain(en.person.contactRequired)
    expect(hint().textContent).not.toContain(en.person.contactHelp)
    expect(fieldsRoot().querySelector('input[type="email"]')!.closest('[data-person-fields] > *')!.textContent).not.toContain(en.person.contactRequired)
    expect([...fieldsRoot().children].map(c => c.tagName + c.className)).toEqual(before)
    expect(document.body.querySelector('#form-person')).not.toBeNull()
  })
})
