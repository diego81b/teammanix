import { afterEach, describe, expect, it, vi } from 'vitest'
import { useActiveSection } from '../../app/composables/useActiveSection'
import { inSetup } from './helpers'

class FakeObserver {
  static last: FakeObserver
  targets: Element[] = []
  constructor(private callback: IntersectionObserverCallback, readonly options?: IntersectionObserverInit) { FakeObserver.last = this }
  observe(el: Element) { this.targets.push(el) }
  disconnect() { this.targets = [] }
  show(visible: string[]) {
    const entries = this.targets.map(target => ({ target, isIntersecting: visible.includes(target.id), intersectionRatio: visible.includes(target.id) ? 1 : 0 }))
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver)
  }
}

const add = (id: string) => document.body.appendChild(Object.assign(document.createElement('section'), { id }))

describe('useActiveSection', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    document.documentElement.style.removeProperty('--tm-header-h')
  })

  it('observes and marks sections that appear after mount', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    add('late-b')
    const ids = ref(['late-b'])
    const c = await inSetup(() => useActiveSection(ids))
    await nextTick()

    add('late-a')
    ids.value = ['late-a', 'late-b']
    await nextTick()
    expect(FakeObserver.last.targets.map(t => t.id)).toEqual(['late-a', 'late-b'])

    FakeObserver.last.show(['late-b'])
    expect(c.activeId.value).toBe('late-b')
    FakeObserver.last.show(['late-a', 'late-b'])
    expect(c.activeId.value).toBe('late-a')
  })

  it('ignores what sits under the header and the 16px below it', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    document.documentElement.style.setProperty('--tm-header-h', '56px')
    add('a')
    await inSetup(() => useActiveSection(['a']))
    await nextTick()

    expect(FakeObserver.last.options?.rootMargin).toBe('-72px 0px 0px 0px')
  })

  it('marks the last section once the end of the page is on screen', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    const ids = ['a', 'b', 'c']
    ids.forEach(add)
    const c = await inSetup(() => useActiveSection(ids))
    c.sentinel.value = add('end')
    await nextTick()

    FakeObserver.last.show(['b', 'c', 'end'])
    expect(c.activeId.value).toBe('c')
  })
})
