import { clubSummary, type ClubPlayer } from './certificate-summary.rules';

const TODAY = '2026-11-10';
const plus = (n: number) => new Date(Date.UTC(2026, 10, 10 + n)).toISOString().slice(0, 10);
const player = (personId: string, expiry: string | null, over: Partial<ClubPlayer> = {}): ClubPlayer => ({
  personId,
  name: personId,
  surname: 'Rossi',
  expiry,
  team: 'U14',
  ...over,
});

describe('clubSummary', () => {
  it('counts expired, missing and expiring people and leaves out valid ones', () => {
    const out = clubSummary([player('a', plus(20)), player('b', plus(-5)), player('c', null), player('d', plus(31))], TODAY, 5);
    expect(out.counts).toEqual({ expired: 1, missing: 1, expiring: 1 });
    expect(out.rows.map((r) => [r.personId, r.status, r.expiry, r.daysLeft])).toEqual([
      ['b', 'expired', plus(-5), -5],
      ['c', 'missing', null, null],
      ['a', 'expiring', plus(20), 20],
    ]);
  });

  it('counts a person enrolled in two teams once, with both team names sorted', () => {
    const out = clubSummary([player('a', null, { team: 'U16' }), player('a', null, { team: 'U14' })], TODAY, 5);
    expect(out.counts).toEqual({ expired: 0, missing: 1, expiring: 0 });
    expect(out.rows.map((r) => r.teams)).toEqual([['U14', 'U16']]);
  });

  it('orders expired by date, then missing by name, then expiring by date, ties by surname, name, id', () => {
    const out = clubSummary(
      [
        player('soon2', plus(2)),
        player('soon1', plus(10)),
        player('m4', null, { surname: 'Bianchi', name: 'Zoe' }),
        player('m3', null, { surname: 'Bianchi', name: 'Anna' }),
        player('m2', null, { surname: 'Bianchi', name: 'Anna' }),
        player('m1', null, { surname: null, name: 'Zed' }),
        player('old2', plus(-90)),
        player('old1', plus(-1)),
      ],
      TODAY,
      10,
    );
    expect(out.rows.map((r) => r.personId)).toEqual(['old2', 'old1', 'm1', 'm2', 'm3', 'm4', 'soon2', 'soon1']);
  });

  it('cuts the rows to the limit and keeps the counts exact', () => {
    const out = clubSummary([player('a', null), player('b', plus(-1)), player('c', plus(3))], TODAY, 2);
    expect(out.rows.map((r) => r.personId)).toEqual(['b', 'a']);
    expect(out.counts).toEqual({ expired: 1, missing: 1, expiring: 1 });
  });
});
