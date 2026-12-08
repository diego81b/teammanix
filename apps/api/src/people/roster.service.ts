import { UniqueConstraintViolationException } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { AuthorizationsService } from '../permissions/authorizations.service';
import type { SummaryCertificate } from '../certificates/certificates.service';
import { CertificatesService } from '../certificates/certificates.service';
import type { AuthContext } from '../common/auth-context';
import { AuditAction, SeasonStatus, EnrollmentStatus, EnrollmentType } from '../entities/enums';
import { Enrollment } from '../entities/enrollment.entity';
import { Person } from '../entities/person.entity';
import { Season } from '../entities/season.entity';
import { Team } from '../entities/team.entity';
import { canReadRoster, canReadSeasonEvents } from '../events/visibility';
import { type StaffRoleRef, staffRoleRef, usableStaffRole } from '../staff-roles/staff-roles.service';
import { editable } from '../structure/season.rules';
import { consumeExpected, currentByPerson } from './expected-injury.loader';
import type { ExpectedPeriod } from './expected-injury.rules';
import type { EnrollmentDto, EditEnrollmentDto, EnrollmentStatusDto, StaffEnrollmentsDto } from './dto-admin';
import { type EnrollmentData, type EnrollmentError, allowedPosition, seasonToEnroll, validateEnrollment } from './enrollment.rules';

export interface RosterRow {
  id: string;
  personId: string;
  name: string;
  surname: string | null;
  type: EnrollmentType;
  staffRole: StaffRoleRef | null;
  position: string | null;
  jerseyNumber: number | null;
  status: EnrollmentStatus;
  /** Players only: a staff certificate is never shown here (rule 11). */
  certificate: SummaryCertificate | null;
}

export interface EnrollmentOut extends Omit<RosterRow, 'name' | 'surname' | 'certificate'> {
  seasonId: string;
  endedAt: string | null;
}

/**
 * The injured state belongs to the person, not to the team: a new player enrollment starts injured when
 * the person is injured in another open enrollment of a season that is not closed.
 */
export async function startingStatus(em: EntityManager, personId: string, type: EnrollmentType): Promise<EnrollmentStatus> {
  if (type !== EnrollmentType.PLAYER) return EnrollmentStatus.AVAILABLE;
  const injured = await em.count(Enrollment, {
    person: personId,
    type: EnrollmentType.PLAYER,
    endedAt: null,
    status: EnrollmentStatus.INJURED,
    season: { status: { $ne: SeasonStatus.CLOSED } },
  });
  return injured > 0 ? EnrollmentStatus.INJURED : EnrollmentStatus.AVAILABLE;
}

/** The roster as staff reads it: who is in the team, no contacts. Certificates only with `certificates.status`. */
export interface TeamRoster {
  teamName: string;
  seasonName: string;
  seasonStatus: SeasonStatus;
  /** The person can set the injured state (`people.manage`, season not closed). For the UI only: the route checks again. */
  canSetStatus: boolean;
  canSeeCertificates: boolean;
  /** `expectedInjury` is filled only for who can set the status; null for everybody else, managers included. */
  rows: (RosterRow & { expectedInjury: ExpectedPeriod | null })[];
}

export const ERRORS: Record<EnrollmentError, { message: string; code: string }> = {
  STAFF_ROLE_REQUIRED: { message: 'For staff, specify the role', code: 'STAFF_ROLE_REQUIRED' },
  STAFF_ROLE_NOT_ALLOWED: { message: 'The staff role does not apply to a player', code: 'STAFF_ROLE_NOT_ALLOWED' },
  PLAYER_DATA_NOT_ALLOWED: { message: 'Position and jersey apply only to a player', code: 'PLAYER_DATA_NOT_ALLOWED' },
  INVALID_NUMBER_JERSEY: { message: 'Invalid jersey number', code: 'INVALID_NUMBER_JERSEY' },
  INVALID_POSITION: { message: 'The position is not provided by the sport profile', code: 'INVALID_POSITION' },
};

/** Positions allowed by the sport profile of the team the season belongs to. */
export async function allowedPositions(em: EntityManager, seasonId: string): Promise<string[]> {
  const st = await em.findOneOrFail(Season, seasonId, { populate: ['team.sportProfile'] });
  return st.team.sportProfile.positions;
}

/** Enrollment as it is today, with season and end date. Also used by cloning and promotion. */
export function enrollmentOut(i: Enrollment): EnrollmentOut {
  return {
    id: i.id,
    personId: i.person.id,
    type: i.type,
    staffRole: staffRoleRef(i.staffRole),
    position: i.position,
    jerseyNumber: i.jerseyNumber,
    status: i.status,
    seasonId: i.season.id,
    endedAt: i.endedAt,
  };
}

const closedSeason = () => new ConflictException({ message: 'The season is closed', code: 'SEASON_CLOSED' });
const closedEnrollment = () => new ConflictException({ message: 'The enrollment is closed', code: 'ENROLLMENT_CLOSED' });

@Injectable()
export class RosterService {
  constructor(
    private readonly em: EntityManager,
    private readonly audit: AuditService,
    private readonly certificates: CertificatesService,
    private readonly authz: AuthorizationsService,
  ) {}

  /** Only open enrollments and non-disabled people. */
  async roster(seasonId: string): Promise<RosterRow[]> {
    await this.season(seasonId);
    const enrollments = await this.em.find(
      Enrollment,
      { season: seasonId, endedAt: null, person: { disabledAt: null } },
      { populate: ['person', 'staffRole'], orderBy: { type: 'desc', person: { surname: 'asc', name: 'asc' } } },
    );
    const certificates = await this.certificates.summary(
      enrollments.filter((i) => i.type === EnrollmentType.PLAYER).map((i) => i.person.id),
    );
    return enrollments.map((i) => ({
      ...this.out(i),
      name: i.person.name,
      surname: i.person.surname,
      certificate: certificates.get(i.person.id) ?? null,
    }));
  }

  /**
   * The roster of a season for staff of that season, managers in scope and the admin (same rule as the declared
   * absences of the team). A player of the team is refused (403); who has no relation with the team gets 404, as for
   * a season that does not exist: players of other teams are not even visible.
   */
  async teamRoster(a: AuthContext, seasonId: string): Promise<TeamRoster> {
    const target = await this.authz.target(a.clubId as string, { seasonId }); // 404 SEASON_NOT_FOUND
    const season = await this.em.findOneOrFail(Season, { id: seasonId, club: a.clubId as string }, { filters: false, populate: ['team'] });
    const own = a.personId ? await this.em.find(Enrollment, { person: a.personId, season: seasonId }, { filters: false, fields: ['type'] }) : [];
    const scope = { id: seasonId, sectionId: target.sectionId, teamId: target.teamId as string };
    if (!canReadRoster(a.roles, own.map((e) => e.type), scope)) {
      if (!canReadSeasonEvents(a.roles, own.length ? [seasonId] : [], scope)) {
        throw new NotFoundException({ message: 'Season not found', code: 'SEASON_NOT_FOUND' });
      }
      throw new ForbiddenException({ message: 'You do not have permission for this operation', code: 'PERMISSION_DENIED' });
    }
    const canSeeCertificates = await this.authz.can(a, 'certificates.status', { seasonId });
    const canSetStatus = season.status !== SeasonStatus.CLOSED && (await this.authz.can(a, 'people.manage', { seasonId }));
    const base = await this.roster(seasonId);
    const expected = canSetStatus ? await currentByPerson(this.em, base.filter((r) => r.type === EnrollmentType.PLAYER).map((r) => r.personId)) : new Map<string, ExpectedPeriod | null>();
    const rows = base.map((r) => ({
      ...r,
      certificate: canSeeCertificates ? r.certificate : null,
      expectedInjury: r.type === EnrollmentType.PLAYER ? (expected.get(r.personId) ?? null) : null,
    }));
    // Dates of an expected injury are health data (art. 9): the read is audited, never the dates.
    if (rows.some((r) => r.expectedInjury)) {
      await this.audit.register({ action: AuditAction.EXPECTED_INJURY_READ, userId: a.userId, clubId: a.clubId, entity: 'Season', entityId: seasonId });
    }
    return { teamName: season.team.name, seasonName: season.name, seasonStatus: season.status, canSetStatus, canSeeCertificates, rows };
  }

  async enroll(a: AuthContext, seasonId: string, dto: EnrollmentDto): Promise<EnrollmentOut> {
    const st = await this.season(seasonId);
    if (!editable(st.status)) throw closedSeason();
    this.check({ type: dto.type, staffRoleId: dto.staffRoleId, position: dto.position, jerseyNumber: dto.jerseyNumber });
    await this.checkPosition(st.id, dto.position);
    const role = dto.staffRoleId ? await usableStaffRole(this.em, dto.staffRoleId) : null;
    const person = await this.em.findOne(Person, dto.personId);
    if (!person) throw new NotFoundException({ message: 'Person not found', code: 'PERSON_NOT_FOUND' });
    if (person.disabledAt) throw new ConflictException({ message: 'The person is disabled', code: 'PERSON_DISABLED' });
    const exists = await this.em.count(Enrollment, { season: st.id, person: person.id, type: dto.type });
    if (exists > 0) throw new ConflictException({ message: 'The person is already enrolled', code: 'ENROLLMENT_EXISTS' });

    const i = this.em.create(Enrollment, {
      club: a.clubId as string,
      season: st,
      person,
      type: dto.type,
      staffRole: role,
      position: dto.position ?? null,
      jerseyNumber: dto.jerseyNumber ?? null,
      status: await startingStatus(this.em, person.id, dto.type),
    });
    try {
      await this.em.flush();
    } catch (e) {
      // Two simultaneous requests: the unique constraint settles the race.
      if (e instanceof UniqueConstraintViolationException) {
        throw new ConflictException({ message: 'The person is already enrolled', code: 'ENROLLMENT_EXISTS' });
      }
      throw e;
    }
    return this.outComplete(i);
  }

  /**
   * Enrolls one person as staff in the open season of each chosen team (the active one, else the draft), in the order of
   * `teamIds`. All or nothing: a team without an open season or a person already staff in one of the seasons refuses
   * the whole request, so nothing is left half done.
   */
  async enrollStaff(a: AuthContext, personId: string, dto: StaffEnrollmentsDto): Promise<EnrollmentOut[]> {
    const person = await this.em.findOne(Person, personId);
    if (!person) throw new NotFoundException({ message: 'Person not found', code: 'PERSON_NOT_FOUND' });
    if (person.disabledAt) throw new ConflictException({ message: 'The person is disabled', code: 'PERSON_DISABLED' });
    const role = await usableStaffRole(this.em, dto.staffRoleId);
    const teams = await this.em.count(Team, { id: { $in: dto.teamIds } });
    if (teams !== dto.teamIds.length) throw new NotFoundException({ message: 'Team not found', code: 'TEAM_NOT_FOUND' });

    const seasons = await this.em.find(Season, { team: { $in: dto.teamIds } });
    const targets = dto.teamIds.map((teamId) => {
      const id = seasonToEnroll(seasons.filter((s) => s.team.id === teamId));
      if (!id) throw new ConflictException({ message: 'The team has no open season', code: 'NO_OPEN_SEASON' });
      return seasons.find((s) => s.id === id) as Season;
    });
    const exists = await this.em.count(Enrollment, { person: person.id, type: EnrollmentType.STAFF, season: { $in: targets.map((s) => s.id) } });
    if (exists > 0) throw new ConflictException({ message: 'The person is already enrolled', code: 'ENROLLMENT_EXISTS' });

    const created = targets.map((season) =>
      this.em.create(Enrollment, {
        club: a.clubId as string,
        season,
        person,
        type: EnrollmentType.STAFF,
        staffRole: role,
        position: null,
        jerseyNumber: null,
        status: EnrollmentStatus.AVAILABLE,
      }),
    );
    try {
      await this.em.flush();
    } catch (e) {
      // Two simultaneous requests: the unique constraint settles the race, nothing was written.
      if (e instanceof UniqueConstraintViolationException) {
        throw new ConflictException({ message: 'The person is already enrolled', code: 'ENROLLMENT_EXISTS' });
      }
      throw e;
    }
    return created.map((i) => this.outComplete(i));
  }

  async edit(a: AuthContext, id: string, dto: EditEnrollmentDto): Promise<EnrollmentOut> {
    const i = await this.open(id);
    this.check({
      type: i.type,
      staffRoleId: dto.staffRoleId ?? i.staffRole?.id,
      position: dto.position ?? i.position,
      jerseyNumber: dto.jerseyNumber ?? i.jerseyNumber,
    });
    await this.checkPosition(i.season.id, dto.position);
    const statusBefore = i.status;
    // Keeping the role it already has is always fine, even if archived since; a different one must be usable.
    if (dto.staffRoleId !== undefined && dto.staffRoleId !== i.staffRole?.id) i.staffRole = await usableStaffRole(this.em, dto.staffRoleId);
    if (dto.position !== undefined) i.position = dto.position;
    if (dto.jerseyNumber !== undefined) i.jerseyNumber = dto.jerseyNumber;
    if (dto.status !== undefined) i.status = dto.status;
    await this.saveStatus(a, i, statusBefore);
    return this.outComplete(i);
  }

  /**
   * Status only, for staff with `people.manage` in the team of the enrollment. The write reaches the person's
   * enrollments in other teams too, for this one field.
   */
  async setStatus(a: AuthContext, id: string, dto: EnrollmentStatusDto): Promise<EnrollmentOut> {
    if (!(await this.authz.sees(a, { enrollmentId: id }))) {
      throw new NotFoundException({ message: 'Enrollment not found', code: 'ENROLLMENT_NOT_FOUND' });
    }
    await this.authz.request(a, 'people.manage', { enrollmentId: id });
    const i = await this.open(id);
    const statusBefore = i.status;
    i.status = dto.status;
    await this.saveStatus(a, i, statusBefore);
    return this.outComplete(i);
  }

  /** Flushes the changes of `i` and, when the status moved, shares it with the person's other enrollments and audits each one. */
  private async saveStatus(a: AuthContext, i: Enrollment, statusBefore: EnrollmentStatus) {
    const touched = i.status !== statusBefore ? [i, ...(await this.shareStatus(i))] : [];
    // Confirming the injury consumes the expected periods of the person.
    const consumed = i.status === EnrollmentStatus.INJURED && statusBefore !== EnrollmentStatus.INJURED ? await consumeExpected(this.em, i.person.id) : [];
    await this.em.flush();
    for (const id of consumed) {
      await this.audit.register({ action: AuditAction.EXPECTED_INJURY_ENDED, userId: a.userId, clubId: a.clubId, entity: 'Enrollment', entityId: id, meta: { by: 'confirmed' } });
    }
    for (const e of touched) {
      await this.audit.register({
        action: AuditAction.ENROLLMENT_STATUS_MODIFIED,
        userId: a.userId,
        clubId: a.clubId,
        entity: 'Enrollment',
        entityId: e.id,
        meta: { from: statusBefore, a: i.status, origin: i.id },
      });
    }
  }

  /** Copies the status of a player enrollment to the other open player enrollments of the person. Status only, no cause. */
  private async shareStatus(origin: Enrollment): Promise<Enrollment[]> {
    if (origin.type !== EnrollmentType.PLAYER) return [];
    const others = await this.em.find(Enrollment, {
      person: origin.person.id,
      type: EnrollmentType.PLAYER,
      endedAt: null,
      id: { $ne: origin.id },
      status: { $ne: origin.status },
      season: { status: { $ne: SeasonStatus.CLOSED } },
    });
    for (const e of others) e.status = origin.status;
    return others;
  }

  /** Closes the enrollment from today: the person leaves the roster, the history stays. */
  async close(a: AuthContext, id: string): Promise<EnrollmentOut> {
    const i = await this.open(id);
    i.endedAt = new Date().toISOString().slice(0, 10);
    await this.em.flush();
    await this.audit.register({ action: AuditAction.ENROLLMENT_CLOSED, userId: a.userId, clubId: a.clubId, entity: 'Enrollment', entityId: i.id });
    return this.outComplete(i);
  }

  /** An enrollment can be touched only if the season is not closed and the enrollment is still open. */
  private async open(id: string): Promise<Enrollment> {
    const i = await this.em.findOne(Enrollment, id, { populate: ['season', 'staffRole'] });
    if (!i) throw new NotFoundException({ message: 'Enrollment not found', code: 'ENROLLMENT_NOT_FOUND' });
    if (!editable(i.season.status)) throw closedSeason();
    if (i.endedAt) throw closedEnrollment();
    return i;
  }

  private async season(id: string): Promise<Season> {
    const st = await this.em.findOne(Season, id);
    if (!st) throw new NotFoundException({ message: 'Season not found', code: 'SEASON_NOT_FOUND' });
    return st;
  }

  /** A new position must be in the sport profile. One already stored is not rechecked if unchanged. */
  private async checkPosition(seasonId: string, position: string | null | undefined) {
    if (position === undefined || position === null) return;
    if (!allowedPosition(position, await allowedPositions(this.em, seasonId))) throw new BadRequestException(ERRORS.INVALID_POSITION);
  }

  private check(d: EnrollmentData) {
    const e = validateEnrollment(d);
    if (e) throw new BadRequestException(ERRORS[e]);
  }

  private out(i: Enrollment): Omit<EnrollmentOut, 'seasonId' | 'endedAt'> {
    return {
      id: i.id,
      personId: i.person.id,
      type: i.type,
      staffRole: staffRoleRef(i.staffRole),
      position: i.position,
      jerseyNumber: i.jerseyNumber,
      status: i.status,
    };
  }

  private outComplete(i: Enrollment): EnrollmentOut {
    return enrollmentOut(i);
  }
}
