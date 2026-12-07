import type { ClubDto } from '../types/api'

/** Club profile (admin only): renames the active club. */
export function useClubProfile() {
  const api = useApi()
  return {
    rename: (name: string) => api<ClubDto>('/club/current', { method: 'PATCH', body: { name: name.trim() } }),
  }
}
