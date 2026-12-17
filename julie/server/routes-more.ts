import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Add, Env, Ctx } from './app.ts';
import { tx } from './db.ts';
import { hashPassword, verifyPassword, createSession, SESSION_DAYS } from './auth.ts';
import { obj, reqStr, optStr, optBool, oneOf, newId, type Row } from './util.ts';
import { AppError, badRequest, conflict, notFound } from '../src/lib/errors.ts';
import { audit, BADGES, courseProgress, getSetting, notify, securityEvent } from './services.ts';
import { localDay, utcDay } from '../src/lib/time/day.ts';

const PKG_VERSION: string = (() => { try { return JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version ?? '0.0.0'; } catch { return '0.0.0'; } })();
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;
const DAY = 86_400_000;
const addDays = (ymd: string, n: number) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);

export function moreRoutes(e: Env, add: Add) {
  const { db, config } = e;
  const uidOf = (c: Ctx) => c.auth!.user.id;
  const iso = (d: Date) => d.toISOString();
  const n = (sql: string, ...a: any[]) => (db.prepare(sql).get(...a) as Row).n as number;
  const cookie = (token: string, days: number) => `julie_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${days * 86400}${config.secureCookies ? '; Secure' : ''}`;

  // ── Account security ──
  add('POST', '/api/auth/change-password', { limiter: 'auth' }, (c) => {
    const b = obj(c.body); const uid = uidOf(c);
    const cur = typeof b.currentPassword === 'string' ? b.currentPassword.slice(0, 200) : '';
    const next = b.newPassword;
    if (typeof next !== 'string' || next.length < 10 || next.length > 200) throw badRequest('newPassword must be 10-200 characters');
    const u = db.prepare('SELECT password_hash FROM users WHERE id=?').get(uid) as Row;
    if (!verifyPassword(cur, u.password_hash)) { securityEvent(db, 'auth.password_change_failed', 'MEDIUM', uid, c.ip, {}, c.now); throw new AppError(403, 'INVALID_CREDENTIALS', 'Current password is incorrect'); }
    if (cur === next) throw badRequest('The new password must be different from the current one');
    const token = tx(db, () => { db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(next), uid); db.prepare('DELETE FROM sessions WHERE user_id=?').run(uid); return createSession(db, uid, c.now, SESSION_DAYS); });
    audit(db, uid, 'user.password_change', 'user', uid, {}, c, c.now);
    return { body: { ok: true }, headers: { 'Set-Cookie': cookie(token, SESSION_DAYS) } }; // every old session is gone; this device gets a fresh one
  });
  add('POST', '/api/auth/logout-others', {}, (c) => {
    const r = db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(uidOf(c), sha(c.token!));
    return { body: { signedOut: Number(r.changes) } };
  });

  // ── Badges, progress, search ──
  add('GET', '/api/badges', {}, (c) => {
    const have = new Map((db.prepare('SELECT badge_key,awarded_at FROM user_badges WHERE user_id=?').all(uidOf(c)) as Row[]).map((r) => [r.badge_key as string, r.awarded_at as string]));
    const items = BADGES.map((b) => ({ key: b.key, name: b.name, description: b.description, earned: have.has(b.key), awardedAt: have.get(b.key) ?? null }));
    return { body: { items, earned: items.filter((i) => i.earned).length } };
  });

  add('GET', '/api/progress', { perm: 'progress:self' }, (c) => {
    const uid = uidOf(c); const tz = c.auth!.user.timezone;
    const enrolled = db.prepare(`SELECT course_id, status FROM enrollments WHERE user_id=? AND status<>'DROPPED'`).all(uid) as Row[];
    let total = 0, done = 0;
    for (const r of enrolled) { const p = courseProgress(db, uid, r.course_id); total += p.totalLessons; done += p.completedLessons; }
    const today = localDay(c.now, tz); const dow = new Date(today + 'T00:00:00Z').getUTCDay(); const monday = addDays(today, -((dow + 6) % 7));
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, day: addDays(monday, i), count: 0 }));
    const since = new Date(Date.parse(monday + 'T00:00:00Z') - DAY).toISOString();
    const bump = (ts: string) => { const d = localDay(new Date(ts), tz); const slot = week.find((w) => w.day === d); if (slot) slot.count++; };
    for (const r of db.prepare('SELECT completed_at t FROM lesson_progress WHERE user_id=? AND completed_at>=?').all(uid, since) as Row[]) bump(r.t);
    for (const r of db.prepare(`SELECT submitted_at t FROM attempts WHERE user_id=? AND status='GRADED' AND submitted_at>=?`).all(uid, since) as Row[]) bump(r.t);
    const xpDays = Array.from({ length: 7 }, (_, i) => ({ day: addDays(today, i - 6), xp: 0 }));
    for (const r of db.prepare('SELECT amount a, created_at t FROM xp_events WHERE user_id=? AND created_at>=?').all(uid, new Date(c.now.getTime() - 8 * DAY).toISOString()) as Row[]) { const slot = xpDays.find((x) => x.day === localDay(new Date(r.t), tz)); if (slot) slot.xp += r.a; }
    return { body: { overall: { percent: total ? Math.round((done / total) * 100) : 0, totalLessons: total, completedLessons: done },
      courses: enrolled.length, completedCourses: enrolled.filter((r) => r.status === 'COMPLETED').length, quizzesPassed: n('SELECT COUNT(DISTINCT quiz_id) n FROM attempts WHERE user_id=? AND passed=1', uid),
      week, xpLast7: xpDays, xpWeek: xpDays.reduce((s, x) => s + x.xp, 0) } };
  });

  add('GET', '/api/search', { perm: 'course:read' }, (c) => {
    const q = (c.query.q ?? '').trim().slice(0, 80);
    if (q.length < 2) return { body: { courses: [], lessons: [], news: [] } };
    const l = like(q);
    return { body: {
      courses: (db.prepare(`SELECT id,title,subject FROM courses WHERE status='PUBLISHED' AND (title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR subject LIKE ? ESCAPE '\\') LIMIT 8`).all(l, l, l) as Row[]).map((r) => ({ id: r.id, title: r.title, subject: r.subject })),
      lessons: (db.prepare(`SELECT lo.id, lo.title, co.title course_title FROM lessons lo JOIN courses co ON co.id=lo.course_id WHERE lo.status='PUBLISHED' AND co.status='PUBLISHED' AND (lo.title LIKE ? ESCAPE '\\' OR lo.summary LIKE ? ESCAPE '\\') LIMIT 8`).all(l, l) as Row[]).map((r) => ({ id: r.id, title: r.title, courseTitle: r.course_title })),
      news: (db.prepare(`SELECT title, slug FROM news_articles WHERE status='PUBLISHED' AND (title LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\') LIMIT 8`).all(l, l) as Row[]).map((r) => ({ title: r.title, slug: r.slug })) } };
  });

  add('GET', '/api/news/categories', { auth: 'none' }, () => ({ body: { items: (db.prepare(`SELECT c.slug, c.name, COUNT(a.id) n FROM news_categories c LEFT JOIN news_articles a ON a.category_id=c.id AND a.status='PUBLISHED' GROUP BY c.id ORDER BY c.name`).all() as Row[]).map((r) => ({ slug: r.slug, name: r.name, count: r.n })) } }));

  // ── Public config + admin settings ──
  const readSettings = () => ({ registrationOpen: getSetting(db, 'registration_open', '1') === '1', banner: getSetting(db, 'banner', '') });
  add('GET', '/api/public-config', { auth: 'none' }, () => ({ body: readSettings() }));
  add('GET', '/api/admin/settings', { perm: 'settings:manage' }, () => ({ body: readSettings() }));
  add('PATCH', '/api/admin/settings', { perm: 'settings:manage' }, (c) => {
    const b = obj(c.body); const open = optBool(b, 'registrationOpen'); const banner = optStr(b, 'banner', 200);
    const put = (k: string, v: string) => db.prepare(`INSERT INTO system_settings(key,value,updated_by,updated_at) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`).run(k, v, uidOf(c), iso(c.now));
    if (open !== undefined) put('registration_open', open ? '1' : '0');
    if (banner !== undefined) put('banner', banner.trim());
    audit(db, uidOf(c), 'settings.update', 'system', null, { registrationOpen: open, banner: banner === undefined ? undefined : banner.slice(0, 60) }, c, c.now);
    return { body: readSettings() };
  });

  // ── Admin: broadcast, payments, overview ──
  add('POST', '/api/admin/notifications/broadcast', { perm: 'notification:broadcast' }, (c) => {
    const b = obj(c.body); const title = reqStr(b, 'title', 1, 120); const body = reqStr(b, 'body', 1, 500);
    const audience = oneOf(b, 'audience', ['ALL', 'STUDENT', 'TEACHER', 'DEVELOPER'] as const);
    const ids = (audience === 'ALL' ? db.prepare(`SELECT id FROM users WHERE status='ACTIVE'`).all() : db.prepare(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role=? AND r.revoked_at IS NULL WHERE u.status='ACTIVE'`).all(audience)) as Row[];
    tx(db, () => { for (const r of ids) notify(db, r.id, 'ANNOUNCEMENT', title, body, c.now); });
    audit(db, uidOf(c), 'notification.broadcast', 'notification', null, { audience, recipients: ids.length, title }, c, c.now);
    return { status: 201, body: { sent: ids.length } };
  });
  add('GET', '/api/admin/payments', { perm: 'payment:read' }, () => ({ body: { items: (db.prepare(`SELECT p.*, u.email FROM payments p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 100`).all() as Row[]).map((p) => ({ id: p.id, email: p.email, planCode: p.plan_code, amountCents: p.amount_cents, currency: p.currency, status: p.status, provider: p.provider, createdAt: p.created_at, paidAt: p.paid_at })) } }));

  function systemStatus() {
    let dbOk = true; try { db.prepare('SELECT 1').get(); } catch { dbOk = false; }
    const up = Math.floor(process.uptime());
    return [
      { key: 'api', label: 'API server', status: 'ok', detail: `Up ${up >= 3600 ? Math.floor(up / 3600) + 'h ' + Math.floor((up % 3600) / 60) + 'm' : Math.max(1, Math.floor(up / 60)) + 'm'}` },
      { key: 'database', label: 'Database', status: dbOk ? 'ok' : 'down', detail: dbOk ? 'Connected' : 'Unreachable' },
      { key: 'storage', label: 'File storage', status: 'ok', detail: 'Local disk' },
      { key: 'ai', label: 'Julie AI provider', status: config.ai ? 'ok' : 'off', detail: config.ai ? config.ai.name : 'Not configured' },
      { key: 'payments', label: 'Payments webhook', status: config.paymentWebhookSecret ? 'ok' : 'off', detail: config.paymentWebhookSecret ? 'Configured' : 'Not configured' },
    ];
  }
  const currentVersion = () => (db.prepare('SELECT version, released_at FROM app_releases ORDER BY released_at DESC LIMIT 1').get() as Row | undefined) ?? { version: PKG_VERSION, released_at: null };
  const ACTION_TEXT: Record<string, string> = { 'role.grant': 'Role granted', 'role.revoke': 'Role revoked', 'access_grant.create': 'Access granted', 'access_grant.revoke': 'Access revoked', 'user.status_change': 'Account status changed', 'news.create': 'News article created', 'news.update': 'News article updated', 'plan.update': 'Plan updated', 'feature_flag.create': 'Feature flag created', 'feature_flag.update': 'Feature flag changed', 'release.create': 'Release published', 'settings.update': 'Settings changed', 'notification.broadcast': 'Notification sent', 'api_key.create': 'API key created', 'api_key.revoke': 'API key revoked', 'subject.create': 'Subject created', 'developer_app.create': 'Application created', 'resource.upload': 'Resource uploaded', 'user.password_change': 'Password changed' };

  add('GET', '/api/admin/overview', { perm: 'analytics:read' }, (c) => {
    const now = c.now; const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); const prevStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const cur = (db.prepare(`SELECT currency FROM payments WHERE status='SUCCEEDED' GROUP BY currency ORDER BY SUM(amount_cents) DESC LIMIT 1`).get() as Row | undefined)?.currency ?? 'USD';
    const rev = (from: string, to: string) => n(`SELECT COALESCE(SUM(amount_cents),0) n FROM payments WHERE status='SUCCEEDED' AND currency=? AND paid_at>=? AND paid_at<?`, cur, from, to);
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1)); return { label: d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), from: d.toISOString(), to: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString() }; });
    const activeSub = `status IN ('ACTIVE','TRIALING') AND (period_end IS NULL OR period_end>?)`; const nowIso = iso(now);
    const planShare = db.prepare(`SELECT plan_code code, COUNT(*) n FROM subscriptions WHERE ${activeSub} GROUP BY plan_code`).all(nowIso) as Row[];
    const recentSubs = (db.prepare(`SELECT s.status, s.period_end, s.plan_code, p.price_cents, p.currency, u.email FROM subscriptions s JOIN users u ON u.id=s.user_id JOIN plans p ON p.code=s.plan_code ORDER BY s.created_at DESC LIMIT 6`).all() as Row[])
      .map((r) => ({ email: r.email, plan: r.plan_code, priceCents: r.price_cents, currency: r.currency, state: ['ACTIVE', 'TRIALING'].includes(r.status) && (!r.period_end || r.period_end > nowIso) ? 'active' : 'ended' }));
    const feed = [
      ...(db.prepare(`SELECT a.action, a.entity_type, a.created_at t, u.email actor FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 8`).all() as Row[]).map((r) => ({ title: ACTION_TEXT[r.action] ?? r.action, detail: r.actor ?? 'system', at: r.t })),
      ...(db.prepare(`SELECT e.created_at t, u.email FROM user_events e JOIN users u ON u.id=e.user_id WHERE e.name='user_registered' ORDER BY e.created_at DESC LIMIT 8`).all() as Row[]).map((r) => ({ title: 'New user registered', detail: r.email, at: r.t })),
      ...(db.prepare(`SELECT p.paid_at t, p.plan_code, u.email FROM payments p JOIN users u ON u.id=p.user_id WHERE p.status='SUCCEEDED' ORDER BY p.paid_at DESC LIMIT 8`).all() as Row[]).map((r) => ({ title: 'Payment received', detail: `${r.email} · ${r.plan_code}`, at: r.t })),
    ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 6);
    return { body: {
      users: { total: n('SELECT COUNT(*) n FROM users'), active30d: n('SELECT COUNT(*) n FROM users WHERE last_login_at>=?', iso(new Date(now.getTime() - 30 * DAY))), newThisMonth: n('SELECT COUNT(*) n FROM users WHERE created_at>=?', iso(monthStart)), newLastMonth: n('SELECT COUNT(*) n FROM users WHERE created_at>=? AND created_at<?', iso(prevStart), iso(monthStart)) },
      subscriptions: { active: n(`SELECT COUNT(*) n FROM subscriptions WHERE ${activeSub}`, nowIso), expiringSoon: n(`SELECT COUNT(*) n FROM subscriptions WHERE ${activeSub} AND period_end IS NOT NULL AND period_end<?`, nowIso, iso(new Date(now.getTime() + 7 * DAY))), ended: n(`SELECT COUNT(*) n FROM subscriptions WHERE NOT (${activeSub})`, nowIso), recent: recentSubs },
      revenue: { currency: cur, total: n(`SELECT COALESCE(SUM(amount_cents),0) n FROM payments WHERE status='SUCCEEDED' AND currency=?`, cur), thisMonth: rev(iso(monthStart), iso(new Date(now.getTime() + DAY))), lastMonth: rev(iso(prevStart), iso(monthStart)), series: months.map((m) => ({ label: m.label, cents: rev(m.from, m.to) })) },
      planShare: planShare.map((r) => ({ code: r.code, count: r.n })),
      system: systemStatus(), version: currentVersion(),
      activities: feed,
      topSubjects: (db.prepare(`SELECT c.subject s, COUNT(*) n FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.status<>'DROPPED' AND c.subject IS NOT NULL GROUP BY c.subject ORDER BY n DESC LIMIT 6`).all() as Row[]).map((r) => ({ subject: r.s, count: r.n })),
      topContent: (db.prepare(`SELECT l.title, c.subject, COUNT(*) n FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id JOIN courses c ON c.id=l.course_id GROUP BY lp.lesson_id ORDER BY n DESC LIMIT 5`).all() as Row[]).map((r) => ({ title: r.title, subject: r.subject, completions: r.n })),
      paymentAccounts: (db.prepare(`SELECT provider, COUNT(*) n, SUM(CASE WHEN status='SUCCEEDED' THEN 1 ELSE 0 END) ok, MAX(created_at) last FROM payments GROUP BY provider`).all() as Row[]).map((r) => ({ provider: r.provider, payments: r.n, succeeded: r.ok, last: r.last })),
      paymentsConfigured: !!config.paymentWebhookSecret,
    } };
  });

  add('GET', '/api/admin/developers', { perm: 'user:read_any' }, () => ({ body: { items: (db.prepare(`SELECT u.id, u.email, u.display_name, u.status, (SELECT COUNT(*) FROM api_keys k WHERE k.user_id=u.id AND k.status='ACTIVE') keys, (SELECT COUNT(*) FROM developer_apps a WHERE a.owner_id=u.id AND a.status='ACTIVE') apps FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='DEVELOPER' AND r.revoked_at IS NULL ORDER BY u.display_name`).all() as Row[]).map((r) => ({ id: r.id, email: r.email, name: r.display_name, status: r.status, activeKeys: r.keys, activeApps: r.apps })) } }));
  add('GET', '/api/admin/ai-stats', { perm: 'analytics:read' }, (c) => {
    const day = utcDay(c.now);
    return { body: { configured: !!config.ai, provider: config.ai?.name ?? null, messagesToday: n('SELECT COALESCE(SUM(request_count),0) n FROM ai_usage WHERE day=?', day), messagesTotal: n(`SELECT COUNT(*) n FROM ai_messages WHERE role='USER'`), users: n('SELECT COUNT(DISTINCT user_id) n FROM ai_messages'),
      daily: Array.from({ length: 7 }, (_, i) => { const d = addDays(day, i - 6); return { day: d, count: n('SELECT COALESCE(SUM(request_count),0) n FROM ai_usage WHERE day=?', d) }; }) } };
  });

  // ── Releases ──
  add('GET', '/api/releases', { perm: 'release:read' }, () => ({ body: { current: currentVersion(), items: (db.prepare('SELECT * FROM app_releases ORDER BY released_at DESC LIMIT 50').all() as Row[]).map((r) => ({ id: r.id, version: r.version, notes: r.notes, releasedAt: r.released_at })) } }));
  add('POST', '/api/releases', { perm: 'release:manage' }, (c) => {
    const b = obj(c.body); const version = reqStr(b, 'version', 5, 20).replace(/^v/i, '');
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw badRequest('version must look like 1.2.3');
    if (db.prepare('SELECT 1 FROM app_releases WHERE version=?').get(version)) throw conflict('That version already exists');
    const id = newId(); db.prepare('INSERT INTO app_releases(id,version,notes,released_at,created_by) VALUES(?,?,?,?,?)').run(id, version, optStr(b, 'notes', 2000) ?? null, iso(c.now), uidOf(c));
    audit(db, uidOf(c), 'release.create', 'release', id, { version }, c, c.now);
    return { status: 201, body: { id, version } };
  });

  // ── Developer: applications, overview, logs, docs ──
  add('GET', '/api/developer/apps', { perm: 'developer:app_manage' }, (c) => ({ body: { items: (db.prepare(`SELECT a.*, (SELECT COUNT(*) FROM api_keys k WHERE k.app_id=a.id AND k.status='ACTIVE') keys FROM developer_apps a WHERE a.owner_id=? ORDER BY a.created_at DESC`).all(uidOf(c)) as Row[]).map((a) => ({ id: a.id, name: a.name, description: a.description, environment: a.environment, status: a.status, activeKeys: a.keys, createdAt: a.created_at })) } }));
  add('POST', '/api/developer/apps', { perm: 'developer:app_manage' }, (c) => {
    const b = obj(c.body); if (n(`SELECT COUNT(*) n FROM developer_apps WHERE owner_id=? AND status='ACTIVE'`, uidOf(c)) >= 20) throw conflict('Active application limit reached (20)');
    const id = newId(); db.prepare('INSERT INTO developer_apps(id,owner_id,name,description,environment,created_at) VALUES(?,?,?,?,?,?)').run(id, uidOf(c), reqStr(b, 'name', 2, 80), optStr(b, 'description', 300) ?? null, oneOf(b, 'environment', ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] as const), iso(c.now));
    audit(db, uidOf(c), 'developer_app.create', 'developer_app', id, {}, c, c.now);
    return { status: 201, body: { id } };
  });
  add('PATCH', '/api/developer/apps/:id', { perm: 'developer:app_manage' }, (c) => {
    const status = oneOf(obj(c.body), 'status', ['ACTIVE', 'ARCHIVED'] as const);
    const r = db.prepare('UPDATE developer_apps SET status=? WHERE id=? AND owner_id=?').run(status, c.params.id, uidOf(c)); // another developer's app looks nonexistent
    if (r.changes === 0) throw notFound('Application not found');
    return { body: { ok: true } };
  });

  add('GET', '/api/developer/overview', { perm: 'developer:app_manage' }, (c) => {
    const uid = uidOf(c); const now = c.now; const today = utcDay(now); const monthStart = today.slice(0, 7) + '-01';
    const prevStart = utcDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));
    const keyIds = `(SELECT id FROM api_keys WHERE user_id=?)`;
    const sum = (from: string, to: string) => n(`SELECT COALESCE(SUM(request_count),0) n FROM api_usage WHERE api_key_id IN ${keyIds} AND day>=? AND day<?`, uid, from, to);
    const total = sum(monthStart, addDays(today, 1)); const prev = sum(prevStart, monthStart);
    const dayCount = Number(today.slice(8, 10));
    const series = Array.from({ length: dayCount }, (_, i) => { const d = monthStart.slice(0, 8) + String(i + 1).padStart(2, '0'); return { day: d, count: n(`SELECT COALESCE(SUM(request_count),0) n FROM api_usage WHERE api_key_id IN ${keyIds} AND day=?`, uid, d) }; });
    const endpoints = (db.prepare(`SELECT path, COUNT(*) n FROM api_logs WHERE api_key_id IN ${keyIds} AND created_at>=? GROUP BY path ORDER BY n DESC LIMIT 5`).all(uid, monthStart) as Row[]);
    const logTotal = endpoints.reduce((s, r) => s + r.n, 0);
    const m = e.metrics; const mins = Math.max(1, (Date.now() - m.since) / 60000);
    return { body: {
      apps: (db.prepare(`SELECT a.*, (SELECT COUNT(*) FROM api_keys k WHERE k.app_id=a.id AND k.status='ACTIVE') keys FROM developer_apps a WHERE a.owner_id=? AND a.status='ACTIVE' ORDER BY a.created_at DESC LIMIT 5`).all(uid) as Row[]).map((a) => ({ id: a.id, name: a.name, environment: a.environment, activeKeys: a.keys })),
      usage: { total, previousMonth: prev, series, topEndpoints: endpoints.map((r) => ({ path: r.path, count: r.n, percent: logTotal ? Math.round((r.n / logTotal) * 100) : 0 })) },
      system: systemStatus(),
      logs: (db.prepare(`SELECT method, path, status, duration_ms, created_at FROM api_logs WHERE api_key_id IN ${keyIds} ORDER BY created_at DESC LIMIT 6`).all(uid) as Row[]).map((r) => ({ method: r.method, path: r.path, status: r.status, ms: r.duration_ms, at: r.created_at })),
      releases: { current: currentVersion(), previous: (db.prepare('SELECT version, released_at FROM app_releases ORDER BY released_at DESC LIMIT 4 OFFSET 1').all() as Row[]).map((r) => ({ version: r.version, releasedAt: r.released_at })) },
      flags: (db.prepare('SELECT key, enabled FROM feature_flags ORDER BY key LIMIT 8').all() as Row[]).map((f) => ({ key: f.key, enabled: !!f.enabled })),
      performance: { requests: m.total, avgMs: m.total ? Math.round(m.totalMs / m.total) : 0, errorRatePct: m.total ? Math.round((m.errors / m.total) * 1000) / 10 : 0, perMinute: Math.round((m.total / mins) * 10) / 10, uptimeSeconds: Math.floor(process.uptime()), sinceRestart: true },
    } };
  });
  add('GET', '/api/developer/logs', { perm: 'developer:app_manage' }, (c) => ({ body: { items: (db.prepare(`SELECT l.method, l.path, l.status, l.duration_ms, l.created_at, k.name key_name FROM api_logs l JOIN api_keys k ON k.id=l.api_key_id WHERE k.user_id=? ORDER BY l.created_at DESC LIMIT 100`).all(uidOf(c)) as Row[]).map((r) => ({ method: r.method, path: r.path, status: r.status, ms: r.duration_ms, at: r.created_at, key: r.key_name })) } }));
  add('GET', '/api/developer/docs', { perm: 'docs:read' }, () => ({ body: { items: e.routeTable } }));
}
