import { useIntersectionObserver } from '@vueuse/core'
import { activeSection } from '../utils/club-settings'

export function useActiveSection(ids: MaybeRefOrGetter<string[]>) {
  const activeId = ref<string | null>(null)
  const sentinel = ref<HTMLElement | null>(null)
  const visible = new Set<string>()
  const entire = new Set<string>()
  let atBottom = false
  let clicked: string | null = null

  const mounted = ref(false)
  onMounted(() => { mounted.value = true })

  const header = import.meta.client ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tm-header-h')) || 0 : 0
  const mark = (set: Set<string>, id: string, on: boolean) => on ? set.add(id) : set.delete(id)

  useIntersectionObserver(
    () => mounted.value ? [...toValue(ids).map(id => document.getElementById(id)), sentinel.value] : [],
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (target === sentinel.value) {
          atBottom = isIntersecting
          continue
        }
        mark(visible, target.id, isIntersecting)
        mark(entire, target.id, intersectionRatio >= 0.99)
      }
      const next = activeSection(toValue(ids), { visible: [...visible], entire: [...entire], atBottom, clicked })
      clicked = next.clicked
      activeId.value = next.active
    },
    // The extra 16px keep a section showing only its bottom edge from holding the mark.
    { rootMargin: `-${header + 16}px 0px 0px 0px`, threshold: [0, 0.99] },
  )

  function select(id: string) {
    const section = document.getElementById(id)
    if (!section) return
    section.scrollIntoView()
    section.focus({ preventScroll: true })
    clicked = activeId.value = id
  }

  return { activeId, sentinel, select }
}
