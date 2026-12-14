import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { UserModel } from '../models/User.js';
import type { UserRole } from '../utils/jwt.js';

let mongod: MongoMemoryServer;

const rbacProbeRouter = Router();
rbacProbeRouter.get('/rbac-probe/doctor', authenticate, authorizeRoles('DOCTOR'), (_req, res) => {
  res.json({ ok: true, role: 'DOCTOR' });
});
rbacProbeRouter.get('/rbac-probe/staff', authenticate, authorizeRoles('STAFF'), (_req, res) => {
  res.json({ ok: true, role: 'STAFF' });
});
rbacProbeRouter.get('/rbac-probe/admin', authenticate, authorizeRoles('ADMIN'), (_req, res) => {
  res.json({ ok: true, role: 'ADMIN' });
});

const app = createApp(rbacProbeRouter);

const TEST_PASSWORD = 'TestPassword#2026';

function extractCookieValue(cookies: string[] | undefined, name: string): string | undefined {
  if (!cookies) return undefined;
  const match = cookies.find((c) => c.startsWith(`${name}=`));
  if (!match) return undefined;
  return match.split(';')[0]?.split('=')[1];
}

describe('WardRoute Backend Phase 1 Integration (MongoDB + Auth + RBAC)', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());

    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
    const roles: Array<{ email: string; name: string; role: UserRole }> = [
      { email: 'doctor@wardroute.org', name: 'Dr. Test', role: 'DOCTOR' },
      { email: 'staff@wardroute.org', name: 'Staff Test', role: 'STAFF' },
      { email: 'admin@wardroute.org', name: 'Admin Test', role: 'ADMIN' },
    ];

    await UserModel.insertMany(
      roles.map((r) => ({
        ...r,
        passwordHash,
        isActive: true,
      })),
    );

    // Preserved historical maintenance account: must remain in the database
    // but is not a valid access type anymore.
    await UserModel.create({
      email: 'maintenance@wardroute.org',
      name: 'Tech Test',
      role: 'MAINTENANCE',
      passwordHash,
      isActive: true,
    });
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('GET /api/v1/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('rejects invalid credentials with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'doctor@wardroute.org',
      password: 'WrongPassword123',
    });
    expect(res.status).toBe(401);
  });

  it('logs in, sets HttpOnly + XSRF cookies, restores session, and refreshes', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'doctor@wardroute.org',
      password: TEST_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('DOCTOR');
    expect(loginRes.body.user.passwordHash).toBeUndefined();

    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(setCookies.some((c) => c.startsWith('wr_access_token=') && c.includes('HttpOnly'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('wr_refresh_token=') && c.includes('HttpOnly'))).toBe(true);
    expect(setCookies.some((c) => c.startsWith('XSRF-TOKEN='))).toBe(true);

    // Session restoration via /auth/me
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', setCookies);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('doctor@wardroute.org');

    // Refresh session
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', setCookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.user.role).toBe('DOCTOR');
  });

  it('enforces RBAC across all three active roles and blocks retired MAINTENANCE login', async () => {
    const roles: Array<{ email: string; role: UserRole; allowed: string; denied: string }> = [
      { email: 'doctor@wardroute.org', role: 'DOCTOR', allowed: 'doctor', denied: 'admin' },
      { email: 'staff@wardroute.org', role: 'STAFF', allowed: 'staff', denied: 'doctor' },
      { email: 'admin@wardroute.org', role: 'ADMIN', allowed: 'admin', denied: 'staff' },
    ];

    for (const r of roles) {
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: r.email,
        password: TEST_PASSWORD,
      });
      const cookies = loginRes.headers['set-cookie'] as unknown as string[];

      const allowedRes = await request(app)
        .get(`/api/v1/rbac-probe/${r.allowed}`)
        .set('Cookie', cookies);
      expect(allowedRes.status).toBe(200);
      expect(allowedRes.body.role).toBe(r.role);

      const deniedRes = await request(app)
        .get(`/api/v1/rbac-probe/${r.denied}`)
        .set('Cookie', cookies);
      expect(deniedRes.status).toBe(403);
    }

    const maintLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'maintenance@wardroute.org',
      password: TEST_PASSWORD,
    });
    expect(maintLogin.status).toBe(401);
  });

  it('enforces CSRF on logout and revokes refresh token', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'staff@wardroute.org',
      password: TEST_PASSWORD,
    });
    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    const xsrf = extractCookieValue(cookies, 'XSRF-TOKEN')!;

    // Missing CSRF header -> 403
    const badLogout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookies);
    expect(badLogout.status).toBe(403);

    // Valid CSRF header -> 200
    const goodLogout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', cookies)
      .set('X-XSRF-TOKEN', xsrf);
    expect(goodLogout.status).toBe(200);

    // Old refresh token is now revoked
    const staleRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookies);
    expect(staleRefresh.status).toBe(401);
  });
});
