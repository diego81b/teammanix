import type { SportProfileDto, UnitTerm } from '~/types/api'
import { clubUnitTerm } from '~/utils/structure'

/**
 * What the club calls its teams ("team" or "group"), for the labels outside the structure page (menu, scopes).
 * Only the admin has the structure, so a non admin keeps "team" and loads nothing. While loading, and when the
 * request fails, the answer is "team": no error is shown, the labels only keep the default word.
 */
export const useUnitStore = defineStore('unit', () => {
  const term = ref<UnitTerm>('team')
  const hasTeams = ref<boolean>()
  const pending = ref(false)
  // A club change or a second call can overtake a slower answer: only the last call may write.
  let last = 0

  async function refresh() {
    const call = ++last
    const session = useSessionStore()
    hasTeams.value = undefined
    if (!session.token || !session.isAdmin) {
      term.value = 'team'
      pending.value = false
      return
    }
    pending.value = true
    const structure = useStructure()
    const [tree, profiles] = await Promise.allSettled([structure.tree(), structure.profiles()])
    if (call !== last) return
    hasTeams.value = tree.status === 'fulfilled' ? tree.value.teams.length > 0 : undefined
    term.value = tree.status === 'fulfilled' && profiles.status === 'fulfilled' ? clubUnitTerm(profiles.value, tree.value.teams) : 'team'
    pending.value = false
  }

  /** A page that already holds the tree hands it over, with no request. */
  function apply(teams: { sportProfile: string }[], profiles: SportProfileDto[]) {
    last++
    hasTeams.value = teams.length > 0
    pending.value = false
    if (profiles.length) term.value = clubUnitTerm(profiles, teams)
  }

  return { term, hasTeams, pending, refresh, apply }
})
