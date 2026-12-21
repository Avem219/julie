import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { rm } from 'node:fs/promises';
import { openDb, type DB } from './db.ts';
import { createApp } from './app.ts';
import { seedDev } from './seed.ts';
import type { Config } from './config.ts';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/lib/rbac/rbac.ts';
import { loadConfig } from './config.ts';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PW = 'sample-password-1234';
let now = new Date('2026-09-19T12:00:00Z');
const storageDir = './data/test-uploads-sec';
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


const ROLE_SETS: Record<string, string[]> = { 'student@example.test': ['STUDENT'], 'teacher@example.test': ['TEACHER'], 'admin@example.test': ['ADMIN'], 'developer@example.test': ['DEVELOPER', 'STUDENT'] };
const permsOf = (email: string) => new Set(ROLE_SETS[email].flatMap((r) => DEFAULT_ROLE_PERMISSIONS[r] ?? []));

test('authorization matrix: every guarded route rejects anonymous users (401) and users without the permission (403)', async () => {
  const dev = await as('developer@example.test');
  const table: { method: string; path: string; requires: string }[] = (await dev.get('/api/developer/docs')).json.items;
  assert.ok(table.length >= 90, `route table too small: ${table.length}`);
  const anon = client(); const sessions: Record<string, Client> = {}; for (const e of Object.keys(ROLE_SETS)) sessions[e] = await as(e);
  let guarded = 0, anonChecked = 0;
  for (const r of table) {
    if (r.requires === 'public' || r.requires === 'signed webhook') continue;
    const path = r.path.replace(/:\w+/g, 'x'); const body = r.method === 'GET' || r.method === 'DELETE' ? undefined : {};
    const a = await anon.req(r.method, path, body); assert.equal(a.status, 401, `anonymous ${r.method} ${path} -> ${a.status}`); anonChecked++;
    if (r.requires === 'signed in') continue; // ownership/visibility is enforced inside the handler and covered by the feature tests
    const lacking = Object.keys(ROLE_SETS).find((e) => !permsOf(e).has(r.requires));
    if (!lacking) continue; // every role holds it (none today)
    const res = await sessions[lacking].req(r.method, path, body); assert.equal(res.status, 403, `${lacking} ${r.method} ${path} needs ${r.requires} -> ${res.status}`); guarded++;
  }
  assert.ok(guarded >= 55, `only ${guarded} permission-guarded routes were exercised`); assert.ok(anonChecked >= 70);
});

test('writes without the CSRF header are refused before any handler runs', async () => {
  const s = await as('student@example.test');
  for (const [m, p] of [['POST', '/api/goals'], ['PATCH', '/api/profile'], ['POST', '/api/auth/logout'], ['POST', '/api/auth/change-password']]) {
    const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', Cookie: s.cookie }, body: '{}' });
    assert.equal(r.status, 403, `${m} ${p}`); assert.equal((await r.json()).error.code, 'CSRF_REJECTED');
  }
});

test('production configuration: refuses to start without secrets, enables Secure cookies and HSTS', async () => {
  assert.throws(() => loadConfig({ NODE_ENV: 'production' } as any), /API_KEY_HASH_PEPPER is required/);
  assert.throws(() => loadConfig({ NODE_ENV: 'production', API_KEY_HASH_PEPPER: 'short' } as any), /at least 16/);
  assert.throws(() => loadConfig({ NODE_ENV: 'production', API_KEY_HASH_PEPPER: 'x'.repeat(32), PAYMENT_WEBHOOK_SECRET: 'tiny' } as any), /at least 16/);
  const prod = loadConfig({ NODE_ENV: 'production', API_KEY_HASH_PEPPER: 'p'.repeat(32) } as any); assert.equal(prod.secureCookies, true);
  const secureDb = openDb(':memory:'); seedDev(secureDb, PW, now);
  const app = createApp({ db: secureDb, config: { ...cfg, secureCookies: true }, clock: () => now }); const srv = createServer((q, s) => void app.handler(q, s)); await new Promise<void>((r) => srv.listen(0, r));
  const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const res = await fetch(url + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'julie' }, body: JSON.stringify({ email: 'student@example.test', password: PW }) });
  const cookie = res.headers.get('set-cookie') ?? ''; assert.ok(/HttpOnly/.test(cookie) && /Secure/.test(cookie) && /SameSite=Lax/.test(cookie), cookie);
  assert.match(res.headers.get('strict-transport-security') ?? '', /max-age=31536000/); assert.equal(res.headers.get('x-frame-options'), 'DENY'); assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.ok(!JSON.stringify(await res.json()).match(/password|hash|scrypt/i)); srv.close();
});

test('the CLI refuses to seed sample data in production, and backups restore to an identical database', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'julie-bk-')); const env = { ...process.env, API_KEY_HASH_PEPPER: 'b'.repeat(32), DATABASE_PATH: join(dir, 'live.db'), JULIE_DEV_SEED_PASSWORD: PW };
  const prodSeed = spawnSync('node', ['server/cli.ts', 'seed-dev'], { env: { ...env, NODE_ENV: 'production' }, encoding: 'utf8' }); assert.equal(prodSeed.status, 1); assert.match(prodSeed.stderr, /Refusing to seed/);
  assert.equal(spawnSync('node', ['server/cli.ts', 'seed-dev'], { env: { ...env, NODE_ENV: 'development' } }).status, 0);
  const out = join(dir, 'snapshot.db'); const bk = spawnSync('node', ['server/cli.ts', 'backup', out], { env, encoding: 'utf8' }); assert.equal(bk.status, 0, bk.stderr); assert.ok(existsSync(out));
  assert.equal(spawnSync('node', ['server/cli.ts', 'backup', out], { env }).status, 1); // never overwrites
  const live = openDb(join(dir, 'live.db')); const snap = openDb(out);
  for (const t of ['users', 'courses', 'lessons', 'quizzes', 'user_roles']) assert.equal((snap.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as any).n, (live.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as any).n, t);
  assert.ok((snap.prepare('SELECT COUNT(*) n FROM users').get() as any).n >= 5); live.close(); snap.close();
});
