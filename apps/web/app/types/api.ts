// Types shared with the API (apps/api). Keep them aligned by hand until there is a shared package.

export type Language = 'it' | 'en' | 'fr'

export type ScopeType = 'club' | 'section' | 'team'
export type AccessRole = 'admin' | 'manager'

export interface CtxRole {
  role: AccessRole
  scope: ScopeType
  sectionId: string | null
  teamId: string | null
}

export interface Membership {
  clubId: string
  name: string
  roles: CtxRole[]
  /** true if the account is linked to a record (player or staff) in this club. */
  linkedToPerson: boolean
  /** true if the record exists but the person has not completed it yet. */
  recordToComplete: boolean
  /** Modules on in at least one team of the open enrollments: the menu hides the personal pages of the others. */
  modules: string[]
}

export interface UserDto {
  id: string
  email: string
  name: string
  surname: string
  language: Language
}

/** Response of the club rename (`PATCH /club/current`). */
export interface ClubDto {
  id: string
  name: string
}

/** Response of login, club selection, club creation, invitation acceptance, password change. */
export interface SessionDto {
  accessToken: string
  user: UserDto
  activeClub: { id: string; name: string } | null
  memberships: Membership[]
}

/** Response of GET auth/me (without new token). */
export interface MeDto {
  user: UserDto
  activeClub: Membership | null
  memberships: Membership[]
}

export type InvitationRole = 'admin' | 'manager' | 'staff' | 'player'

/** Response of GET inviti/anteprima: what is behind the link, without email. */
export interface PreviewInvitation {
  club: string
  role: InvitationRole
  scope: ScopeType
  /** Language chosen by the inviter. */
  language: Language
  destination: string | null
  recordName: string | null
}

/** Response of GET invitations/mine: an open invitation for the account email, with the id to accept it. */
export interface MyInvitation extends PreviewInvitation {
  id: string
}

export interface MessageDto {
  message: string
}

export interface RecordDto {
  id: string
  name: string
  surname: string | null
  birthDate: string | null
  email: string | null
  phone: string | null
  toComplete: boolean
}

// --- Slice 2: structure, people, certificates, invitations, roles, permissions ---

export type SeasonStatus = 'draft' | 'active' | 'closed'
export type EnrollmentType = 'player' | 'staff'
/** Permission model of a staff role of the club (rule 14). */
export type StaffPolicyModel = 'coach' | 'assistant_coach' | 'trainer' | 'none'
/** A role of the club's catalog, as the screens that show an enrollment get it. */
export interface StaffRoleRef {
  id: string
  name: string
}

/** An entry of the club's catalog of staff roles (`GET /staff-roles`). */
export interface StaffRoleItem {
  id: string
  name: string
  policyModel: StaffPolicyModel
  mustBeAvailable: boolean
  archived: boolean
}

export type EnrollmentStatus = 'available' | 'injured'
export type CertificateStatus = 'missing' | 'valid' | 'expiring' | 'expired'
export type CertificateType = 'competitive' | 'not_competitive'
export type TeamGender = 'male' | 'female' | 'mixed'
export type InvitationStatus = 'sent' | 'accepted' | 'revoked' | 'expired'

/** Codes only: sport name and positions are translated with `sport.<codice>` and `posizione.<codice>`. */
export type UnitTerm = 'team' | 'group'

/** A staff role the sport profile suggests: the code gives the text (`staffRole.<code>`), model and flag are what the role gets. */
export interface SuggestedStaffRole {
  code: string
  policyModel: StaffPolicyModel
  mustBeAvailable: boolean
}

export interface SportProfileDto {
  code: string
  positions: string[]
  suggestedStaffRoles: SuggestedStaffRole[]
  starterBench: boolean
  maxStarters: number | null
  modulesAvailable: string[]
  /** Word for the team unit: the frontend says "squadra" or "gruppo" from it. */
  unitTerm: UnitTerm
}

export interface SeasonDto {
  id: string
  teamId: string
  name: string
  startDate: string
  endDate: string
  status: SeasonStatus
  league: string | null
}

export interface SectionDto {
  id: string
  name: string
}

export interface TeamDto {
  id: string
  /** Null for a team outside any section. */
  sectionId: string | null
  name: string
  sportProfile: string
  modulesActive: string[]
  category: string | null
  gender: TeamGender | null
}

export type TeamTree = TeamDto & { seasons: SeasonDto[] }
/** Flat: the sections and, apart, every team of the club with its section id. */
export interface StructureTree {
  sections: SectionDto[]
  teams: TeamTree[]
}

export interface SummaryCertificate {
  status: CertificateStatus
  expiry: string | null
}

export interface RosterRow {
  id: string
  personId: string
  name: string
  surname: string | null
  type: EnrollmentType
  staffRole: StaffRoleRef | null
  position: string | null
  jerseyNumber: number | null
  status: EnrollmentStatus
  certificate: SummaryCertificate | null
}

/** Expected injury: `returnDate` is the first day available again. Dates only. */
export interface ExpectedPeriod {
  startDate: string
  returnDate: string
}

/** Roster of the team as staff reads it. */
export interface TeamRoster {
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
  canSetStatus: boolean
  canSeeCertificates: boolean
  /** `expectedInjury` is filled only for who can set the status. */
  rows: (RosterRow & { expectedInjury: ExpectedPeriod | null })[]
}

export interface EnrollmentOut {
  id: string
  personId: string
  type: EnrollmentType
  staffRole: StaffRoleRef | null
  position: string | null
  jerseyNumber: number | null
  status: EnrollmentStatus
  seasonId: string
  endedAt: string | null
}

export interface PersonDto {
  id: string
  name: string
  surname: string | null
  birthDate: string | null
  email: string | null
  phone: string | null
  toComplete: boolean
  disabled: boolean
}

export interface EnrollmentPersonDto {
  id: string
  seasonId: string
  season: string
  teamId: string
  team: string
  /** Null for a team outside any section. */
  section: string | null
  type: EnrollmentType
  staffRole: StaffRoleRef | null
  position: string | null
  jerseyNumber: number | null
  status: EnrollmentStatus
  endedAt: string | null
}

export interface PersonDetail extends PersonDto {
  certificate: SummaryCertificate | null
  enrollments: EnrollmentPersonDto[]
}

export interface CertificateDto {
  id: string
  personId: string
  type: CertificateType
  issueDate: string
  expiryDate: string
  status: CertificateStatus
  hasFile: boolean
  fileType: string | null
}

export interface PersonCertificates extends SummaryCertificate {
  certificates: CertificateDto[]
}

export interface ClubSettings {
  certificatesWithFile: boolean
  blockCertificateExpired: boolean
  warnNoCoachAvailable: boolean
}

export interface InvitationDto {
  id: string
  email: string
  role: InvitationRole
  scope: ScopeType
  sectionId: string | null
  teamId: string | null
  personId: string | null
  status: InvitationStatus
  language: Language
  expiresAt: string
}

export interface RoleDto {
  id: string
  userId: string
  name: string
  surname: string
  email: string
  role: AccessRole
  scope: ScopeType
  sectionId: string | null
  teamId: string | null
  destination: string | null
}

export type PolicyKey =
  | 'events.manage'
  | 'callups.manage'
  | 'attendances.record'
  | 'suspensions.manage'
  | 'people.manage'
  | 'people.disable'
  | 'certificates.status'
  | 'certificates.file'

export type RolePolicy = AccessRole | StaffPolicyModel | 'player'
export type DiffPolicy = Partial<Record<PolicyKey, boolean>>

export interface PermissionDtoRole {
  role: RolePolicy
  /** Name of the club's staff role, staff enrollments only. */
  staffRoleName: string | null
  scope: ScopeType
  destination: string | null
  season: string | null
}

export interface PermissionDto {
  userId: string
  name: string
  surname: string
  email: string
  roles: PermissionDtoRole[]
  diff: DiffPolicy
  defaultValue: PolicyKey[]
  effective: PolicyKey[]
  editable: boolean
}

// --- Slice 3: events ---

export type EventType = 'training' | 'match' | 'other'
export type EventStatus = 'scheduled' | 'cancelled' | 'postponed' | 'concluded'
export type HomeAway = 'home' | 'away' | 'neutral'

export interface VenueDto {
  id: string
  name: string
  address: string | null
}

export interface OpponentDto {
  id: string
  name: string
}

export interface EventDto {
  id: string
  seasonId: string
  teamId: string
  type: EventType
  title: string | null
  start: string
  end: string
  venue: { id: string, name: string } | null
  note: string | null
  status: EventStatus
  opponent: { id: string, name: string } | null
  homeAway: HomeAway | null
  competition: string | null
  /** The series that made it, or null for an event planned one by one. */
  seriesId: string | null
  /** Edited by hand: "all future ones" does not touch it. */
  exception: boolean
}

export type Weekday = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU'

/** Recurring trainings: a weekly rule that makes real events. Days are club-local, the time is the club's wall clock. */
export interface SeriesDto {
  id: string
  seasonId: string
  teamId: string
  type: EventType
  title: string | null
  venue: { id: string, name: string } | null
  weekdays: Weekday[]
  intervalWeeks: number
  startDate: string
  endDate: string
  timeStart: string
  durationMinutes: number
  eventCount: number
}

/** What removing the future sessions of a series does (the confirmation) or did (the result). */
export interface SeriesRemovalDto {
  /** Sessions that go. */
  sessions: number
  /** Players with a call-up or a response on them. */
  players: number
  /** Sessions of the series that stay: held, in progress or with the attendance check open. */
  kept: number
}

/** An event in the personal calendar or the home: the event plus where it belongs. */
export interface CalendarEntryDto extends EventDto {
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
}

export interface PendingAnswer extends CalendarEntryDto {
  enrollmentId: string
}

export interface CallupToSend extends CalendarEntryDto {
  unsent: number
}

export interface MyCallupItems {
  answers: PendingAnswer[]
  toSend: CallupToSend[]
}

/** A team season whose calendar the person can open. */
export interface CalendarSeasonDto {
  seasonId: string
  seasonName: string
  seasonStatus: SeasonStatus
  teamId: string
  teamName: string
  /** Null for a team outside any section. */
  sectionName: string | null
}

export type CallupSeverity = 'hard' | 'confirm' | 'warning'

/** Why a player cannot be called up or should be looked at. The code is translated as `callup.reason.<code>`. */
export interface CallupReason {
  code: string
  severity: CallupSeverity
  /** ISO day until which the block lasts, when known. */
  until?: string | null
  /** A suspension: this is match `match` of `total`. */
  match?: number
  total?: number
}

export type CallupResponse = 'pending' | 'confirmed' | 'declined'
export type Placement = 'starter' | 'bench'

/** Row of the lists seen by staff, managers and admin. */
export interface CallupRow {
  enrollmentId: string
  personId: string
  name: string
  surname: string | null
  jerseyNumber: number | null
  position: string | null
  status: EnrollmentStatus
  /** Only for called-up people. */
  response: CallupResponse | null
  placement: Placement | null
  /** The call-up was already sent. */
  notified: boolean
  reasons: CallupReason[]
}

export interface StaffCallups {
  event: EventDto
  view: 'manage' | 'read'
  starterBench: boolean
  blockCertificate: boolean
  calledUp: CallupRow[]
  callable: CallupRow[]
  notCallable: CallupRow[]
  /** Every staff member of the season with their answer. */
  staff: StaffAnswerRow[]
  /** The viewer's own call-up as a player, when they are also a player of the season and called up. */
  ownCallup: { enrollmentId: string, response: CallupResponse } | null
  /** The club asks for it and no coach declared available. */
  noCoachWarning: boolean
}

export type ReasonDecline = 'commitment_personal' | 'work' | 'not_available'

/** A staff member of the season and their answer for the event: null = no answer yet. */
export interface StaffAnswerRow {
  enrollmentId: string
  name: string
  surname: string | null
  staffRole: StaffRoleRef | null
  response: CallupResponse | null
  mine: boolean
  /** Only on the viewer's own row: the declared absence that covers the event (`until` null: no end). */
  absence?: { until: string | null } | null
  /** Only on the viewer's own row: the suspension that covers the match (`until` set for a period). */
  suspension?: { match: number, total: number, until: string | null } | null
}

export interface AvailableStaff {
  enrollmentId: string
  name: string
  surname: string | null
  staffRole: StaffRoleRef | null
}

export interface AnswerResult {
  enrollmentId: string
  response: CallupResponse
  reason: ReasonDecline | null
  responseAt: string | null
}

/** One change of answer, with its date. For staff, managers and the admin. */
export interface AnswerChange {
  from: CallupResponse
  fromReason: ReasonDecline | null
  to: CallupResponse
  reason: ReasonDecline | null
  changedAt: string
}

/** What the player gets: who is called up and the answers, nothing else. */
export interface PlayerCallups {
  event: EventDto
  view: 'player'
  iAmCalledUp: boolean
  calledUp: { enrollmentId: string, name: string, surname: string | null, jerseyNumber: number | null, response: CallupResponse, mine: boolean }[]
  /** Only the staff who declared available. */
  staff: AvailableStaff[]
}

export type CallupsDto = StaffCallups | PlayerCallups

export interface AbsenceOut {
  id: string
  startDate: string
  endDate: string | null
}

/** An answer already given to an event that a new absence covers. */
export interface AffectedEvent {
  eventId: string
  type: EventType
  title: string | null
  start: string
  response: CallupResponse
}

export interface AbsenceResult {
  absence: AbsenceOut
  affected: AffectedEvent[]
}

/** An open enrollment of the logged in person with their absences as entered. */
export interface MyEnrollmentAbsences {
  enrollmentId: string
  type: EnrollmentType
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
  seasonStart: string
  seasonEnd: string
  /** Players: own state and the expected injury still running. */
  status: EnrollmentStatus
  expectedInjury: ExpectedPeriod | null
  absences: AbsenceOut[]
}

/** A player whose certificate expires within 30 days or has expired: status and dates, never the file. */
export interface CertificateDue {
  personId: string
  name: string
  surname: string | null
  status: 'expiring' | 'expired'
  expiry: string
  /** Negative once expired. */
  daysLeft: number
}

export interface ClubCertificateRow {
  personId: string
  name: string
  surname: string | null
  status: 'expired' | 'missing' | 'expiring'
  expiry: string | null
  daysLeft: number | null
  teams: string[]
}

export interface ClubCertificateSummary {
  counts: Record<ClubCertificateRow['status'], number>
  rows: ClubCertificateRow[]
}

/** A person of the season with declared absences, dates only and merged, for staff, managers and the admin. */
export interface SeasonAbsences {
  enrollmentId: string
  personId: string
  name: string
  surname: string | null
  type: EnrollmentType
  staffRole: StaffRoleRef | null
  absences: { startDate: string, endDate: string | null }[]
}

export type SuspensionFormKind = 'period' | 'matches'

/** A match a suspension covers now, in calendar order: match `number` of `of`, `served` once it is played. */
export interface CoveredMatch {
  eventId: string
  start: string
  number: number
  of: number
  served: boolean
}

export interface SuspensionOut {
  id: string
  enrollmentId: string
  form: SuspensionFormKind
  startDate: string
  matchCount: number | null
  endDate: string | null
  competitions: string[]
  originEventId: string | null
  covered: CoveredMatch[]
  served: number
  remaining: number
  completed: boolean
}

/** A suspension in the team list, with who it is for. */
export interface SeasonSuspension extends SuspensionOut {
  personId: string
  name: string
  surname: string | null
  type: EnrollmentType
}

export interface MyEnrollmentSuspensions {
  enrollmentId: string
  type: EnrollmentType
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
  suspensions: SuspensionOut[]
}

/** What the team screen needs to write: the season, who can be suspended and whether the reader may record. */
export interface SuspensionContext {
  seasonName: string
  teamName: string
  status: SeasonStatus
  seasonStart: string
  seasonEnd: string
  canManage: boolean
  people: { enrollmentId: string, name: string, surname: string | null, type: EnrollmentType }[]
}

export type AttendanceOutcome = 'present' | 'late' | 'absent_excused' | 'absent' | 'injured'

/** Counts of an event. `rate` is attended (present or late) over the people recorded and available (not injured), null when nobody was. */
export interface AttendanceSummary {
  present: number
  late: number
  absentExcused: number
  absent: number
  injured: number
  notRecorded: number
  total: number
  attended: number
  rate: number | null
}

/** A disabled person keeps the row for the totals; the name is hidden from everybody but the admin. */
export interface AttendanceRow {
  enrollmentId: string
  type: EnrollmentType
  staffRole: StaffRoleRef | null
  jerseyNumber: number | null
  name: string | null
  surname: string | null
  disabled: boolean
  outcome: AttendanceOutcome | null
}

export type AttendanceDto =
  | { view: 'manage' | 'read', event: EventDto, canRecord: boolean, summary: AttendanceSummary, rows: AttendanceRow[] }
  | { view: 'stats', event: EventDto, summary: AttendanceSummary }
  | {
    view: 'player'
    event: EventDto
    mine: { enrollmentId: string, outcome: AttendanceOutcome | null } | null
    staffPresent: { enrollmentId: string, name: string | null, surname: string | null, staffRole: StaffRoleRef | null }[]
  }

/** Counts of the outcomes recorded plus the days and matches missed, for one player or for the whole team. `injured` is a count only. */
export interface StatisticsTotals {
  present: number
  late: number
  absentExcused: number
  absent: number
  injured: number
  attended: number
  /** Attended over the events recorded where the person was available, 0 to 1; null when none. */
  rate: number | null
  absenceDays: number
  suspendedMatches: number
}

export interface StatisticsRow extends StatisticsTotals {
  enrollmentId: string
  name: string | null
  surname: string | null
  disabled: boolean
}

export interface SeasonStatistics {
  view: 'full' | 'totals' | 'own'
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
  rows: StatisticsRow[]
  totals: StatisticsTotals | null
  mine: StatisticsRow | null
}

export interface OwnStatistics {
  seasonId: string
  teamName: string
  seasonName: string
  seasonStatus: SeasonStatus
  mine: StatisticsRow
}
