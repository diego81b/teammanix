import { certificateStatus, daysUntil } from './certificate.rules';
import type { DuePlayer } from './certificate-due.rules';

export interface ClubPlayer extends DuePlayer {
  team: string;
}

export interface ClubRow {
  personId: string;
  name: string;
  surname: string | null;
  status: 'expired' | 'missing' | 'expiring';
  expiry: string | null;
  daysLeft: number | null;
  teams: string[];
}

export interface ClubSummary {
  counts: Record<ClubRow['status'], number>;
  rows: ClubRow[];
}

const URGENCY: Record<ClubRow['status'], number> = { expired: 0, missing: 1, expiring: 2 };

export function clubSummary(players: readonly ClubPlayer[], today: string, limit: number): ClubSummary {
  const people = new Map<string, ClubRow>();
  for (const p of players) {
    const known = people.get(p.personId);
    if (known) {
      known.teams.push(p.team);
      continue;
    }
    const status = certificateStatus(p.expiry, today);
    if (status === 'valid') continue;
    const daysLeft = p.expiry ? daysUntil(p.expiry, today) : null;
    people.set(p.personId, { personId: p.personId, name: p.name, surname: p.surname, status, expiry: p.expiry, daysLeft, teams: [p.team] });
  }
  const rows = [...people.values()].sort(
    (a, b) =>
      URGENCY[a.status] - URGENCY[b.status] ||
      (a.expiry ?? '').localeCompare(b.expiry ?? '') ||
      (a.surname ?? '').localeCompare(b.surname ?? '') ||
      a.name.localeCompare(b.name) ||
      a.personId.localeCompare(b.personId),
  );
  const counts = { expired: 0, missing: 0, expiring: 0 };
  for (const row of rows) {
    counts[row.status]++;
    row.teams.sort((a, b) => a.localeCompare(b));
  }
  return { counts, rows: rows.slice(0, limit) };
}
