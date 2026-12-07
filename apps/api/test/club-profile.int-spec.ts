import { Club } from '../src/entities/club.entity';
import { Environment, startEnvironment } from './helpers';

describe('club profile', () => {
  let t: Environment;
  beforeAll(async () => {
    t = await startEnvironment();
  });
  afterAll(async () => {
    await t?.close();
  });

  async function admin(email: string, clubName: string) {
    const s = await t.newUser(email);
    const c = await t.req('POST', '/club', { token: s.accessToken, body: { name: clubName, acceptDpa: true } });
    expect(c.status).toBe(201);
    return { token: c.body.accessToken as string, clubId: c.body.activeClub.id as string };
  }

  const storedName = async (id: string) => (await t.orm.em.fork().findOneOrFail(Club, id)).name;
  const rename = (token: string, body: unknown) => t.req('PATCH', '/club/current', { token, body });

  it('admin renames the club and gets id and name back', async () => {
    const a = await admin('rename-ok@test.it', 'Old Name');
    const r = await rename(a.token, { name: 'New Name' });
    expect([r.status, r.body]).toEqual([200, { id: a.clubId, name: 'New Name' }]);
    expect(await storedName(a.clubId)).toBe('New Name');
  });

  it('a padded name is stored and returned trimmed', async () => {
    const a = await admin('rename-trim@test.it', 'Old Trim');
    const r = await rename(a.token, { name: '   Padded Club  ' });
    expect(r.status).toBe(200);
    expect(r.body.name).toBe('Padded Club');
    expect(await storedName(a.clubId)).toBe('Padded Club');
  });

  it.each([['empty', ''], ['whitespace only', '   '], ['one character', 'a'], ['201 characters', 'x'.repeat(201)]])(
    'rejects %s with INVALID_DATA and writes nothing',
    async (_label, name) => {
      const a = await admin(`rename-bad-${_label.replace(/\W/g, '')}@test.it`, 'Keep Me');
      const r = await rename(a.token, { name });
      expect([r.status, r.body.codice ?? r.body.code]).toEqual([400, 'INVALID_DATA']);
      expect(await storedName(a.clubId)).toBe('Keep Me');
    },
  );

  it.each([['2 characters', 'ab'], ['200 characters', 'y'.repeat(200)]])('accepts %s', async (_label, name) => {
    const a = await admin(`rename-edge-${_label.replace(/\W/g, '')}@test.it`, 'Edge Old');
    const r = await rename(a.token, { name });
    expect([r.status, r.body.name]).toEqual([200, name]);
  });

  it('a body naming another club is rejected', async () => {
    const a = await admin('rename-target-a@test.it', 'Target A');
    const b = await admin('rename-target-b@test.it', 'Target B');
    for (const extra of [{ clubId: b.clubId }, { id: b.clubId }]) {
      expect((await rename(a.token, { name: 'Hijack', ...extra })).status).toBe(400);
    }
    expect(await storedName(b.clubId)).toBe('Target B');
    expect(await storedName(a.clubId)).toBe('Target A');
  });

  it('a non-admin gets 403 ADMIN_ONLY and the name stays', async () => {
    const a = await admin('rename-role@test.it', 'Role Club');
    await t.req('POST', '/invitations', { token: a.token, body: { email: 'rename-mgr@test.it', role: 'manager' } });
    const mgr = await t.newUser('rename-mgr@test.it');
    const acc = await t.req('POST', '/invitations/accept', { token: mgr.accessToken, body: { token: t.tokenInvitation('rename-mgr@test.it') } });
    expect(acc.status).toBe(200);
    const r = await rename(acc.body.accessToken, { name: 'Not Allowed' });
    expect([r.status, r.body.codice ?? r.body.code]).toEqual([403, 'ADMIN_ONLY']);
    expect(await storedName(a.clubId)).toBe('Role Club');
  });

  it('renaming one club leaves another club untouched', async () => {
    const a = await admin('rename-iso-a@test.it', 'Iso A');
    const b = await admin('rename-iso-b@test.it', 'Iso B');
    expect((await rename(a.token, { name: 'Iso A Renamed' })).status).toBe(200);
    expect(await storedName(b.clubId)).toBe('Iso B');
  });

  it('an invitation sent after the rename names the new club in the mail', async () => {
    const a = await admin('rename-mail@test.it', 'Before Mail');
    await rename(a.token, { name: 'After Mail' });
    await t.req('POST', '/invitations', { token: a.token, body: { email: 'rename-mail-inv@test.it', role: 'manager' } });
    const mail = t.mail.outbox.filter((m) => m.to === 'rename-mail-inv@test.it').at(-1)!;
    expect(mail.subject).toContain('After Mail');
  });
});
