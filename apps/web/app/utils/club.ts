/** Club name bounds, mirroring the API (`CreateClubDto`, `EditClubDto`): 2 to 200 characters after trimming. */
export const CLUB_NAME = { min: 2, max: 200 } as const

export function clubNameValid(name: string): boolean {
  const n = name.trim().length
  return n >= CLUB_NAME.min && n <= CLUB_NAME.max
}
