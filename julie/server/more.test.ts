import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { rm } from 'node:fs/promises';
import { openDb, type DB } from './db.ts';
import { createApp } from './app.ts';
import { seedDev } from './seed.ts';
import type { Config } from './config.ts';

const PW = 'sample-password-1234';
let now = new Date('2026-09-19T12:00:00Z');
const storageDir = './data/test-uploads-more';
const cfg: Config = { nodeEnv: 'test', port: 0, dbPath: ':memory:', secureCookies: false, trustProxy: false, apiKeyPepper: 'test-pepper-1234567890', paymentWebhookSecret: null, ai: null, loginRateLimitPerMin: 1000, apiRateLimitPerMin: 100000, quiet: true, storageDir };

let db: DB, ids: Record<string, string>, server: Server, base: string;
before(async () => {
  db = openDb(':memory:'); ids = seedDev(db, PW, now);
  const app = createApp({ db, config: cfg, clock: () => now });
  server = createServer((req, res) => void app.handler(req, res));
  await new Promise<void>((r) => server.listen(0, r)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => { server.close(); await rm(storageDir, { recursive: true, force: true }); });

class Client {
  cookie = ''; base: string;
  constructor(b: string) { this.base = b; }
  async req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const h: Record<string, string> = { 'X-Requested-With': 'julie', ...headers };
    if (body !== undefined) h['Content-Type'] = 'application/json';
    if (this.cookie) h.Cookie = this.cookie;
    const res = await fetch(this.base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) this.cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    const ct = res.headers.get('content-type') ?? '';
    if (ct.includes('json')) { const t = await res.text(); return { status: res.status, headers: res.headers, json: t ? JSON.parse(t) : null }; }
    return { status: res.status, headers: res.headers, buf: Buffer.from(await res.arrayBuffer()) };
  }
  get = (p: string) => this.req('GET', p); post = (p: string, b: unknown = {}) => this.req('POST', p, b);
  patch = (p: string, b: unknown) => this.req('PATCH', p, b); del = (p: string) => this.req('DELETE', p);
  async login(email: string) { const r = await this.post('/api/auth/login', { email, password: PW }); assert.equal(r.status, 200); return r.json; }
}
const client = () => new Client(base);
const as = async (email: string) => { const c = client(); await c.login(email); return c; };
const courseId = (slug: string) => (db.prepare('SELECT id FROM courses WHERE slug=?').get(slug) as any).id as string;


const courseIdOf = (slug: string) => (db.prepare('SELECT id FROM courses WHERE slug=?').get(slug) as any).id as string;

test('change password: needs the current password, rotates sessions, new password works', async () => {
  const c = client(); await c.post('/api/auth/register', { email: 'pw@example.test', password: 'first-password-123', displayName: 'Pw' });
  const other = client(); await other.post('/api/auth/login', { email: 'pw@example.test', password: 'first-password-123' });
  assert.equal((await c.post('/api/auth/change-password', { currentPassword: 'wrong-password-1', newPassword: 'second-password-123' })).status, 403);
  assert.equal((await c.post('/api/auth/change-password', { currentPassword: 'first-password-123', newPassword: 'short' })).status, 400);
  assert.equal((await c.post('/api/auth/change-password', { currentPassword: 'first-password-123', newPassword: 'first-password-123' })).status, 400);
  assert.equal((await c.post('/api/auth/change-password', { currentPassword: 'first-password-123', newPassword: 'second-password-123' })).status, 200);
  assert.equal((await c.get('/api/auth/me')).status, 200); // this device keeps a fresh session
  assert.equal((await other.get('/api/auth/me')).status, 401); // every other session was ended
  assert.equal((await client().post('/api/auth/login', { email: 'pw@example.test', password: 'first-password-123' })).status, 401);
  assert.equal((await client().post('/api/auth/login', { email: 'pw@example.test', password: 'second-password-123' })).status, 200);
  assert.equal((await client().post('/api/auth/change-password', { currentPassword: 'a', newPassword: 'second-password-123' })).status, 401);
});

test('sign out other devices keeps only the current session', async () => {
  const a = await as('student@example.test'); const b = await as('student@example.test');
  assert.ok((await a.post('/api/auth/logout-others')).json.signedOut >= 1);
  assert.equal((await a.get('/api/auth/me')).status, 200); assert.equal((await b.get('/api/auth/me')).status, 401);
});

test('badges are earned from real activity, once, and notify', async () => {
  const c = client(); await c.post('/api/auth/register', { email: 'badge@example.test', password: 'a-long-password-1', displayName: 'Bee' });
  let b = (await c.get('/api/badges')).json; assert.deepEqual(b.items.filter((x: any) => x.earned).map((x: any) => x.key), ['starter']);
  const fr = courseIdOf('fractions-basics'); await c.post(`/api/courses/${fr}/enroll`);
  const lesson = (await c.get(`/api/courses/${fr}`)).json.lessons[0].id; await c.post(`/api/lessons/${lesson}/complete`);
  b = (await c.get('/api/badges')).json; assert.ok(b.items.find((x: any) => x.key === 'first_steps').earned);
  await c.post(`/api/lessons/${lesson}/complete`); assert.equal((await c.get('/api/badges')).json.earned, b.earned); // no duplicates
  assert.ok((await c.get('/api/notifications')).json.items.some((n: any) => n.title.includes('Badge earned')));
  assert.equal((await client().get('/api/badges')).status, 401);
});

test('progress: overall percent, weekly activity and xp come from stored activity', async () => {
  const c = client(); await c.post('/api/auth/register', { email: 'prog@example.test', password: 'a-long-password-1', displayName: 'Pr' });
  assert.equal((await c.get('/api/progress')).json.overall.percent, 0);
  const fr = courseIdOf('fractions-basics'); await c.post(`/api/courses/${fr}/enroll`);
  await c.post(`/api/lessons/${(await c.get(`/api/courses/${fr}`)).json.lessons[0].id}/complete`);
  const p = (await c.get('/api/progress')).json;
  assert.equal(p.overall.percent, 50); assert.equal(p.courses, 1); assert.equal(p.week.length, 7); assert.equal(p.week[0].label, 'Mon');
  assert.equal(p.week.reduce((s: number, d: any) => s + d.count, 0), 1); assert.equal(p.xpWeek, 10); assert.equal(p.xpLast7.length, 7);
  assert.equal((await (await as('teacher@example.test')).get('/api/progress')).status, 403);
});

test('search finds published courses, lessons and news; short queries return nothing', async () => {
  const s = await as('student@example.test');
  const r = (await s.get('/api/search?q=fraction')).json; assert.ok(r.courses.length >= 1 && r.lessons.length >= 1);
  assert.equal((await s.get('/api/search?q=welcome')).json.news.length >= 1, true);
  const none = (await s.get('/api/search?q=a')).json; assert.equal(none.courses.length + none.lessons.length + none.news.length, 0);
  assert.equal((await s.get('/api/search?q=%25')).json.courses.length, 0); // wildcards are escaped, not interpreted
});

test('course list carries teacher, progress and enrolment status for the courses screen', async () => {
  const s = await as('student@example.test'); const fr = courseIdOf('fractions-basics');
  const item = (await s.get('/api/courses?pageSize=50')).json.items.find((x: any) => x.id === fr);
  assert.equal(item.teacher, 'Tara Teacher (sample)'); assert.equal(typeof item.progress, 'number'); assert.ok('enrollmentStatus' in item);
  const cats = (await fetch(base + '/api/news/categories')).json ? await (await fetch(base + '/api/news/categories')).json() : null; assert.ok(cats.items.some((x: any) => x.slug === 'platform'));
  assert.equal((await (await fetch(base + '/api/news')).json()).items[0].categoryName, 'Platform');
});

test('settings: public config, admin-only changes, closing registration blocks sign-ups', async () => {
  const cfg = await (await fetch(base + '/api/public-config')).json(); assert.equal(cfg.registrationOpen, true);
  assert.equal((await (await as('student@example.test')).patch('/api/admin/settings', { registrationOpen: false })).status, 403);
  const admin = await as('admin@example.test');
  assert.equal((await admin.patch('/api/admin/settings', { registrationOpen: false, banner: 'Maintenance tonight' })).json.banner, 'Maintenance tonight');
  assert.equal((await client().post('/api/auth/register', { email: 'late@example.test', password: 'a-long-password-1', displayName: 'L' })).status, 403);
  assert.equal((await client().post('/api/auth/login', { email: 'student@example.test', password: PW })).status, 200); // existing users unaffected
  await admin.patch('/api/admin/settings', { registrationOpen: true, banner: '' });
  assert.equal((await client().post('/api/auth/register', { email: 'late@example.test', password: 'a-long-password-1', displayName: 'L' })).status, 201);
});

test('broadcast notifications reach the chosen audience only; admin only', async () => {
  const admin = await as('admin@example.test'); const stu = await as('student@example.test'); const tea = await as('teacher@example.test');
  assert.equal((await stu.post('/api/admin/notifications/broadcast', { title: 'x', body: 'y', audience: 'ALL' })).status, 403);
  assert.equal((await admin.post('/api/admin/notifications/broadcast', { title: 'Hi', body: 'b', audience: 'EVERYONE' })).status, 400);
  const before = (await tea.get('/api/notifications')).json.total;
  const r = await admin.post('/api/admin/notifications/broadcast', { title: 'Students only', body: 'Exam week', audience: 'STUDENT' }); assert.equal(r.status, 201); assert.ok(r.json.sent >= 1);
  assert.equal((await tea.get('/api/notifications')).json.total, before);
  assert.ok((await stu.get('/api/notifications')).json.items.some((n: any) => n.title === 'Students only'));
  assert.ok((await admin.get('/api/admin/audit-logs')).json.items.some((l: any) => l.action === 'notification.broadcast'));
});

test('admin overview aggregates real data and is admin-only', async () => {
  const admin = await as('admin@example.test');
  const o = (await admin.get('/api/admin/overview')).json;
  assert.ok(o.users.total >= 5); assert.equal(typeof o.users.active30d, 'number'); assert.equal(o.revenue.series.length, 6);
  assert.ok(o.system.some((x: any) => x.key === 'database' && x.status === 'ok')); assert.ok(o.topSubjects.every((x: any) => x.count >= 1));
  assert.ok(Array.isArray(o.activities) && o.activities.length >= 1); assert.equal(o.paymentsConfigured, false);
  for (const who of ['student@example.test', 'teacher@example.test', 'developer@example.test']) assert.equal((await (await as(who)).get('/api/admin/overview')).status, 403);
  assert.equal((await (await as('student@example.test')).get('/api/admin/payments')).status, 403);
  assert.equal((await admin.get('/api/admin/payments')).status, 200); assert.equal((await admin.get('/api/admin/developers')).status, 200); assert.equal((await admin.get('/api/admin/ai-stats')).json.configured, false);
});

test('releases: developers and admins publish semver versions; students cannot; duplicates rejected', async () => {
  const dev = await as('developer@example.test'); const stu = await as('student@example.test');
  assert.equal((await stu.get('/api/releases')).status, 403);
  assert.equal((await dev.post('/api/releases', { version: 'banana' })).status, 400);
  assert.equal((await dev.post('/api/releases', { version: 'v1.2.0', notes: 'First public build' })).status, 201);
  assert.equal((await dev.post('/api/releases', { version: '1.2.0' })).status, 409);
  now = new Date(now.getTime() + 1000); await (await as('admin@example.test')).post('/api/releases', { version: '1.3.0' });
  const r = (await dev.get('/api/releases')).json; assert.equal(r.current.version, '1.3.0'); assert.equal(r.items.length, 2);
});

test('developer apps are private; keys can attach to an owned app only; overview, logs and docs are real', async () => {
  const dev = await as('developer@example.test'); const stu = await as('student@example.test');
  assert.equal((await stu.get('/api/developer/overview')).status, 403);
  const app = await dev.post('/api/developer/apps', { name: 'Reporting service', environment: 'PRODUCTION' }); assert.equal(app.status, 201);
  assert.equal((await dev.post('/api/developer/apps', { name: 'x', environment: 'PRODUCTION' })).status, 400);
  assert.equal((await dev.post('/api/developer/keys', { name: 'k1', scopes: ['courses:read'], appId: 'nope' })).status, 404);
  const key = await dev.post('/api/developer/keys', { name: 'k1', scopes: ['courses:read'], appId: app.json.id }); assert.equal(key.status, 201);
  const keys = (await dev.get('/api/developer/keys')).json.items; assert.equal(keys.find((k: any) => k.name === 'k1').appName, 'Reporting service');
  for (let i = 0; i < 3; i++) assert.equal((await fetch(base + '/api/v1/courses', { headers: { Authorization: `Bearer ${key.json.key}` } })).status, 200);
  const o = (await dev.get('/api/developer/overview')).json;
  assert.equal(o.usage.total, 3); assert.equal(o.usage.topEndpoints[0].path, '/api/v1/courses'); assert.equal(o.logs.length, 3); assert.ok(o.apps.some((a: any) => a.name === 'Reporting service'));
  assert.ok(o.performance.requests > 0 && o.performance.sinceRestart === true); assert.ok(o.flags.length >= 1);
  assert.equal((await dev.get('/api/developer/logs')).json.items.length, 3);
  const docs = (await dev.get('/api/developer/docs')).json.items; assert.ok(docs.some((d: any) => d.path === '/api/v1/courses') && docs.some((d: any) => d.path === '/api/badges'));
  const other = client(); await other.post('/api/auth/register', { email: 'dev2@example.test', password: 'a-long-password-1', displayName: 'D2' });
  await (await as('admin@example.test')).post(`/api/admin/users/${(db.prepare("SELECT id FROM users WHERE email='dev2@example.test'").get() as any).id}/roles`, { role: 'DEVELOPER' });
  assert.equal((await other.patch(`/api/developer/apps/${app.json.id}`, { status: 'ARCHIVED' })).status, 404); // another developer's app
  assert.equal((await other.get('/api/developer/apps')).json.items.length, 0);
  assert.equal((await dev.patch(`/api/developer/apps/${app.json.id}`, { status: 'ARCHIVED' })).status, 200);
});
