import type { CallupToSend, MyCallupItems, PendingAnswer, SeasonStatus } from '../types/api'

export type HomeView = 'loading' | 'first-steps' | 'admin' | 'member' | 'member-no-team'

export function homeView({ admin, hasTeams, pending, memberTeams }: { admin: boolean, hasTeams?: boolean, pending: boolean, memberTeams?: boolean }): HomeView {
  if (admin) {
    if (hasTeams === false) return 'first-steps'
    return hasTeams === undefined && pending ? 'loading' : 'admin'
  }
  if (memberTeams === undefined) return 'loading'
  return memberTeams ? 'member' : 'member-no-team'
}

export const memberHasTeam = (seasons: { seasonStatus: SeasonStatus }[]): boolean => seasons.some(s => s.seasonStatus === 'active')

export const firstSteps = (): { key: 'team' | 'season' | 'invite', to?: string }[] => [
  { key: 'team', to: '/structure' },
  { key: 'season' },
  { key: 'invite', to: '/invitations' },
]

export type WaitingItem = { key: string, to: string } & ({ kind: 'answer', event: PendingAnswer } | { kind: 'send', event: CallupToSend })

export function waitingItems({ answers, toSend }: MyCallupItems): WaitingItem[] {
  const row = (kind: WaitingItem['kind'], id: string) => ({ key: `${kind}-${id}`, to: `/events/${id}/callup` })
  return [
    ...answers.map(event => ({ ...row('answer', event.id), kind: 'answer' as const, event })),
    ...toSend.map(event => ({ ...row('send', event.id), kind: 'send' as const, event })),
  ]
}
