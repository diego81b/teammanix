import { EntityManager, type FilterQuery } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { AuthContext } from '../common/auth-context';
import { Callup } from '../entities/callup.entity';
import { Enrollment } from '../entities/enrollment.entity';
import { CallupResponse, EnrollmentType, EventStatus, SeasonStatus } from '../entities/enums';
import { Event } from '../entities/event.entity';
import { toEntry, type CalendarEntryDto } from '../events/calendar.service';
import { AuthorizationsService } from '../permissions/authorizations.service';
import { groupUnsent } from './callup.rules';

export type PendingAnswer = CalendarEntryDto & { enrollmentId: string };
export type CallupToSend = CalendarEntryDto & { unsent: number };

const LIMIT = 20;

const toBePlayed = (): FilterQuery<Event> => ({ status: EventStatus.SCHEDULED, end: { $gt: new Date() }, season: { status: SeasonStatus.ACTIVE } });

// Never by role scope: an admin or a manager would get the drafts of teams that are not theirs.
@Injectable()
export class MineService {
  constructor(
    private readonly em: EntityManager,
    private readonly authz: AuthorizationsService,
  ) {}

  async mine(a: AuthContext): Promise<{ answers: PendingAnswer[]; toSend: CallupToSend[] }> {
    if (!a.personId) return { answers: [], toSend: [] };
    return { answers: await this.answers(a.personId), toSend: await this.toSend(a, a.personId) };
  }

  private async answers(personId: string): Promise<PendingAnswer[]> {
    const rows = await this.em.find(
      Callup,
      {
        response: CallupResponse.PENDING,
        notifiedAt: { $ne: null },
        enrollment: { type: EnrollmentType.PLAYER, endedAt: null, person: { id: personId, disabledAt: null } },
        event: toBePlayed(),
      },
      { populate: ['event.venue', 'event.opponent', 'event.season.team'], orderBy: { event: { start: 'asc', id: 'asc' } }, limit: LIMIT },
    );
    return rows.map((c) => ({ ...toEntry(c.event), enrollmentId: c.enrollment.id }));
  }

  private async toSend(a: AuthContext, personId: string): Promise<CallupToSend[]> {
    const staff = await this.em.find(
      Enrollment,
      { type: EnrollmentType.STAFF, endedAt: null, person: { id: personId, disabledAt: null }, season: { status: SeasonStatus.ACTIVE } },
      { populate: ['season'] },
    );
    const teams = await this.authz.teamsWith(a, 'callups.manage', staff.map((e) => e.season.team.id));
    const seasonIds = staff.filter((e) => teams.has(e.season.team.id)).map((e) => e.season.id);
    if (seasonIds.length === 0) return [];

    // No limit here: a row is one player, so the cap has to fall on the events.
    const unsent = await this.em.find(
      Callup,
      {
        notifiedAt: null,
        enrollment: { type: EnrollmentType.PLAYER, endedAt: null, person: { disabledAt: null } },
        event: { $and: [toBePlayed(), { season: { $in: seasonIds } }] },
      },
      { fields: ['event'] },
    );
    const counts = groupUnsent(unsent.map((c) => ({ eventId: c.event.id })));
    if (counts.size === 0) return [];

    const events = await this.em.find(
      Event,
      { id: { $in: [...counts.keys()] } },
      { populate: ['venue', 'opponent', 'season.team'], orderBy: { start: 'asc', id: 'asc' }, limit: LIMIT },
    );
    return events.map((e) => ({ ...toEntry(e), unsent: counts.get(e.id) as number }));
  }
}
