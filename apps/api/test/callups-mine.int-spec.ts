import { SportProfile } from '../src/entities/sport-profile.entity';
import { Environment, startEnvironment, createTeams, roleId } from './helpers';

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const slot = (offset: number) => ({ start: `${day(offset)}T16:00:00Z`, end: `${day(offset)}T17:30:00Z` });

describe('call-ups: what waits for the person', () => {
  let t: Environment;
  beforeAll(async () => {
    t = await startEnvironment();
    const em = t.orm.em.fork();
    em.create(SportProfile, { code: 'football', positions: ['goalkeeper'], modulesAvailable: ['attendances'] } as never);
    await em.flush();
  });
  afterAll(async () => {
    await t?.close();
  });

  const ok = async (status: number, token: string, method: string, url: string, body?: object) => {
    const r = await t.req(method, url, { token, body });
    expect(r.status).toBe(status);
    return r.body;
  };
  const post = (token: string, url: string, body: object) => ok(201, token, 'POST', url, body);

  async function accept(email: string) {
    const u = await t.newUser(email);
    const body = await ok(200, u.accessToken, 'POST', '/invitations/accept', { token: t.tokenInvitation(email) });
    return { token: body.accessToken as string, userId: u.user.id as string };
  }

  async function club(email: string) {
    const s = await t.newUser(email);
    const admin = (await post(s.accessToken, '/club', { name: `Club ${email}`, acceptDpa: true })).accessToken as string;
    const struct = await createTeams(t.req, admin, { sportProfile: 'football' });
    const team = async (name: string) => {
      const sq = await struct.team(name);
      const st = await post(admin, `/teams/${sq.id}/seasons`, { name: 'Now', startDate: day(-60), endDate: day(400) });
      return { teamId: sq.id as string, seasonId: st.id as string };
    };
    const t1 = await team('T1');
    const t2 = await team('T2');
    const person = async (tag: string) => post(admin, '/people', { name: tag, surname: 'Rossi', birthDate: '1990-01-01', email: `${tag}-${email}` });
    const enroll = async (seasonId: string, personId: string, type: 'player' | 'staff', staffRole?: string) =>
      post(admin, `/seasons/${seasonId}/enrollments`, { personId, type, ...(staffRole ? { staffRoleId: await roleId(t.req, admin, staffRole) } : {}) });
    const certify = (personId: string) => post(admin, `/people/${personId}/certificates`, { type: 'competitive', issueDate: day(-10), expiryDate: day(365) });
    const withAccount = async (seasonId: string, tag: string, type: 'player' | 'staff', staffRole?: string) => {
      const p = await person(tag);
      const enrollment = await enroll(seasonId, p.id, type, staffRole);
      await post(admin, '/invitations', { email: `${tag}-${email}`, role: type, personId: p.id });
      if (type === 'player') await certify(p.id);
      return { ...(await accept(`${tag}-${email}`)), personId: p.id as string, enrollmentId: enrollment.id as string };
    };
    const roster = async (tag: string, seasonId = t1.seasonId) => {
      const p = await person(tag);
      const enrollment = await enroll(seasonId, p.id, 'player');
      await certify(p.id);
      return { personId: p.id as string, enrollmentId: enrollment.id as string };
    };
    const coach1 = await withAccount(t1.seasonId, 'c1', 'staff', 'coach');
    const player = await withAccount(t1.seasonId, 'p1', 'player');
    for (const x of [t1, t2]) await ok(200, admin, 'POST', `/seasons/${x.seasonId}/active`);
    const event = (teamId: string, offset: number) => post(admin, `/teams/${teamId}/events`, { type: 'training', ...slot(offset) });
    return { admin, t1, t2, coach1, player, person, enroll, withAccount, roster, event };
  }

  const mine = (token: string) => ok(200, token, 'GET', '/callups/mine');
  const callUp = (token: string, eventId: string, enrollmentId: string) => post(token, `/events/${eventId}/callups`, { enrollmentId });
  const sendCallups = (token: string, eventId: string) => ok(200, token, 'POST', `/events/${eventId}/callups/send`);
  const entry = async (token: string, eventId: string) =>
    (await ok(200, token, 'GET', '/calendar/upcoming')).find((e: { id: string }) => e.id === eventId);
  const counts = (rows: { id: string; unsent: number }[]) => rows.map((r) => [r.id, r.unsent]);
  const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

  it('a coach of two teams gets the unsent call-ups of both, and Send clears the item', async () => {
    const s = await club('cm-1@test.it');
    await s.enroll(s.t2.seasonId, s.coach1.personId, 'staff', 'coach');
    const later = await s.event(s.t1.teamId, 20);
    const sooner = await s.event(s.t2.teamId, 10);
    const a = await s.roster('a', s.t2.seasonId);
    const b = await s.roster('b', s.t2.seasonId);
    await callUp(s.coach1.token, sooner.id, a.enrollmentId);
    await callUp(s.coach1.token, sooner.id, b.enrollmentId);
    await callUp(s.coach1.token, later.id, s.player.enrollmentId);
    await ok(200, s.coach1.token, 'PUT', `/events/${later.id}/availability/me`, { response: 'confirmed' });

    const r = await mine(s.coach1.token);
    expect(r.answers).toEqual([]);
    expect(counts(r.toSend)).toEqual([[sooner.id, 2], [later.id, 1]]);
    expect(r.toSend.map((e: { teamName: string }) => e.teamName)).toEqual(['T2', 'T1']);
    expect(r.toSend[0]).toEqual({ ...(await entry(s.coach1.token, sooner.id)), unsent: 2 });

    await sendCallups(s.coach1.token, sooner.id);
    expect(counts((await mine(s.coach1.token)).toSend)).toEqual([[later.id, 1]]);
  });

  describe('who must not see the drafts', () => {
    const tokens: Record<string, string> = {};
    beforeAll(async () => {
      const email = 'cm-2@test.it';
      const s = await club(email);
      const ev = await s.event(s.t1.teamId, 10);
      await callUp(s.coach1.token, ev.id, (await s.roster('a')).enrollmentId);
      expect((await mine(s.coach1.token)).toSend).toHaveLength(1);

      await post(s.admin, '/invitations', { email: `m-${email}`, role: 'manager', scope: 'team', teamId: s.t1.teamId });
      const manager = await accept(`m-${email}`);
      await ok(200, s.admin, 'PUT', `/permissions/${manager.userId}`, { diff: { 'callups.manage': true } });
      const revoked = await s.withAccount(s.t1.seasonId, 'as', 'staff', 'assistant_coach');
      await ok(200, s.admin, 'PUT', `/permissions/${revoked.userId}`, { diff: { 'callups.manage': false } });
      const coachOfT2 = async (account: string, token: string, tag: string) => {
        const p = await s.person(tag);
        await s.enroll(s.t2.seasonId, p.id, 'staff', 'coach');
        await post(s.admin, '/invitations', { email: account, role: 'staff', personId: p.id });
        return (await ok(200, token, 'POST', '/invitations/accept', { token: t.tokenInvitation(account) })).accessToken as string;
      };
      tokens.admin = await coachOfT2(email, s.admin, 'admin-record');
      tokens.manager = await coachOfT2(`m-${email}`, manager.token, 'manager-record');
      tokens.revoked = revoked.token;
      tokens.trainer = (await s.withAccount(s.t1.seasonId, 'tr', 'staff', 'trainer')).token;
      tokens.otherCoach = (await s.withAccount(s.t2.seasonId, 'c2', 'staff', 'coach')).token;
    });

    it.each([
      ['admin', 'an admin who coaches only another team'],
      ['manager', 'a manager granted callups.manage who coaches only another team'],
      ['trainer', 'a trainer of the team'],
      ['otherCoach', 'a coach of another team'],
      ['revoked', 'a coach whose callups.manage was removed'],
    ])('%s: empty lists for %s', async (who) => {
      expect(await mine(tokens[who] as string)).toEqual({ answers: [], toSend: [] });
    });
  });

  it('only what Send would mark on an event still to be played is listed', async () => {
    const s = await club('cm-3@test.it');
    const good = await s.event(s.t1.teamId, 10);
    await s.event(s.t1.teamId, 11);
    const cancelled = await s.event(s.t1.teamId, 12);
    const postponed = await s.event(s.t1.teamId, 13);
    const ended = await s.event(s.t1.teamId, -2);
    const a = await s.roster('a');
    for (const ev of [cancelled, postponed, ended]) {
      await callUp(s.coach1.token, ev.id, s.player.enrollmentId);
      await sendCallups(s.coach1.token, ev.id);
      await callUp(s.coach1.token, ev.id, a.enrollmentId);
    }
    await ok(200, s.coach1.token, 'POST', `/events/${cancelled.id}/cancel`);
    await ok(200, s.coach1.token, 'POST', `/events/${postponed.id}/postpone`);

    await s.enroll(s.t2.seasonId, s.coach1.personId, 'staff', 'coach');
    const inClosedSeason = await s.event(s.t2.teamId, 14);
    await callUp(s.coach1.token, inClosedSeason.id, (await s.roster('d', s.t2.seasonId)).enrollmentId);
    await ok(200, s.admin, 'POST', `/seasons/${s.t2.seasonId}/close`);

    const closed = await s.roster('closed');
    const disabled = await s.roster('disabled');
    for (const p of [a, closed, disabled]) await callUp(s.coach1.token, good.id, p.enrollmentId);
    await ok(200, s.admin, 'POST', `/enrollments/${closed.enrollmentId}/close`);
    await ok(200, s.admin, 'POST', `/people/${disabled.personId}/disable`);

    expect(counts((await mine(s.coach1.token)).toSend)).toEqual([[good.id, 1]]);
    expect((await mine(s.player.token)).answers).toEqual([]);
  });

  it('more than 20 unsent players over two events keep exact counts, and each list stops at 20 events', async () => {
    const s = await club('cm-4@test.it');
    const events: { id: string }[] = [];
    for (let i = 0; i < 21; i++) events.push(await s.event(s.t1.teamId, 10 + i));
    for (const ev of events) {
      await callUp(s.coach1.token, ev.id, s.player.enrollmentId);
      await sendCallups(s.coach1.token, ev.id);
    }
    const players: { enrollmentId: string }[] = [];
    for (let i = 0; i < 12; i++) players.push(await s.roster(`r${i}`));
    for (const [i, ev] of events.entries()) {
      for (const p of players.slice(0, i === 0 ? 12 : i === 1 ? 11 : 1)) await callUp(s.coach1.token, ev.id, p.enrollmentId);
    }

    const soonest = ids(events.slice(0, 20));
    const { toSend } = await mine(s.coach1.token);
    expect(ids(toSend)).toEqual(soonest);
    expect(toSend.slice(0, 3).map((e: { unsent: number }) => e.unsent)).toEqual([12, 11, 1]);
    expect(ids((await mine(s.player.token)).answers)).toEqual(soonest);
  });

  it('a player sees only their own sent, pending call-up, with their enrollment', async () => {
    const s = await club('cm-5@test.it');
    const waiting = await s.event(s.t1.teamId, 10);
    const draft = await s.event(s.t1.teamId, 11);
    const answered = await s.event(s.t1.teamId, 12);
    const others = await s.event(s.t1.teamId, 13);
    for (const ev of [waiting, draft, answered]) await callUp(s.coach1.token, ev.id, s.player.enrollmentId);
    await callUp(s.coach1.token, others.id, (await s.roster('a')).enrollmentId);
    for (const ev of [waiting, answered, others]) await sendCallups(s.coach1.token, ev.id);
    await ok(200, s.player.token, 'PUT', `/events/${answered.id}/callups/me`, { response: 'confirmed' });

    expect(await mine(s.player.token)).toEqual({
      answers: [{ ...(await entry(s.player.token, waiting.id)), enrollmentId: s.player.enrollmentId }],
      toSend: [],
    });

    await ok(200, s.admin, 'POST', `/enrollments/${s.player.enrollmentId}/close`);
    expect((await mine(s.player.token)).answers).toEqual([]);
  });
});
