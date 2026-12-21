import { timingSafeEqual } from 'node:crypto';
import type { Add, Env } from './app.ts';
import { AppError, badRequest } from '../src/lib/errors.ts';
import { obj, reqStr, EMAIL_RE, type Row } from './util.ts';
import { audit, securityEvent } from './services.ts';
import { tx } from './db.ts';

const BOOTSTRAP_KEY = 'first_admin_bootstrap_completed';

export function bootstrapRoutes(e: Env, add: Add) {
  const { db, config } = e;

  add('POST', '/api/auth/bootstrap-admin', { auth: 'none', limiter: 'auth' }, (c) => {
    const expected = config.bootstrapAdminToken;

    // Bootstrap is unavailable unless an explicit server-side token is configured.
    if (!expected) {
      throw new AppError(404, 'NOT_FOUND', 'Not found');
    }

    const supplied = c.req.headers['x-julie-bootstrap-token'];
    const suppliedToken = typeof supplied === 'string' ? supplied : '';

    const expectedBytes = Buffer.from(expected, 'utf8');
    const suppliedBytes = Buffer.from(suppliedToken, 'utf8');

    const valid =
      expectedBytes.length === suppliedBytes.length &&
      timingSafeEqual(expectedBytes, suppliedBytes);

    if (!valid) {
      securityEvent(db, 'admin.bootstrap.failed', 'MEDIUM', null, c.ip, {}, c.now);
      throw new AppError(403, 'FORBIDDEN', 'Invalid bootstrap credentials');
    }

    const body = obj(c.body);
    const email = reqStr(body, 'email', 3, 254).toLowerCase();

    if (!EMAIL_RE.test(email)) {
      throw badRequest('email is not valid');
    }

    const result = tx(db, () => {
      const completed = db.prepare(
        'SELECT value FROM system_settings WHERE key=?'
      ).get(BOOTSTRAP_KEY) as Row | undefined;

      if (completed) {
        return { ok: false as const };
      }

      // Any historical ADMIN role permanently closes bootstrap,
      // including revoked or inactive administrators.
      const historicalAdmin = db.prepare(
        "SELECT 1 FROM user_roles WHERE role='ADMIN' LIMIT 1"
      ).get();

      if (historicalAdmin) {
        db.prepare(
          `INSERT OR IGNORE INTO system_settings(key,value,updated_at)
           VALUES(?,?,?)`
        ).run(BOOTSTRAP_KEY, '1', c.now.toISOString());

        return { ok: false as const };
      }

      const user = db.prepare(
        'SELECT id,email,status FROM users WHERE email=?'
      ).get(email) as Row | undefined;

      if (!user || user.status !== 'ACTIVE') {
        return { missing: true as const };
      }

      db.prepare(
        `INSERT INTO user_roles(user_id,role,granted_at,reason)
         VALUES(?,?,?,?)`
      ).run(user.id, 'ADMIN', c.now.toISOString(), 'one-time initial administrator bootstrap');

      db.prepare(
        `INSERT INTO system_settings(key,value,updated_by,updated_at)
         VALUES(?,?,?,?)`
      ).run(BOOTSTRAP_KEY, '1', user.id, c.now.toISOString());

      audit(
        db,
        null,
        'admin.bootstrap.completed',
        'user',
        user.id,
        { email: user.email },
        { ip: c.ip, requestId: c.requestId },
        c.now
      );

      securityEvent(
        db,
        'admin.bootstrap.completed',
        'HIGH',
        user.id,
        c.ip,
        {},
        c.now
      );

      return { ok: true as const };
    });

    if ('missing' in result) {
      throw new AppError(404, 'NOT_FOUND', 'Active account not found');
    }

    if (!result.ok) {
      throw new AppError(409, 'BOOTSTRAP_CLOSED', 'Administrator bootstrap has already been completed');
    }

    return {
      body: {
        ok: true,
        message: 'Initial administrator access has been created. Sign in again to refresh your permissions.'
      }
    };
  });
}
