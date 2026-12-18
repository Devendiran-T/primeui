import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Admin Panel & User Management Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('provisions initial Super Admin once, rejects duplicates, and authenticates admin sessions', async () => {
    const admin = ctx.adminService.provisionInitialSuperAdmin(
      'root@primeevolves.test',
      'StrongAdminPass!123'
    );
    expect(admin.role).toBe('Super Admin');
    expect(admin.is_initial_super_admin).toBe(true);

    // Prevent duplicate first-admin provisioning
    expect(() =>
      ctx.adminService.provisionInitialSuperAdmin('other@primeevolves.test', 'AnotherPass!123')
    ).toThrow(/already been provisioned/i);

    // Reject unauthenticated access to admin routes
    const unauth = await request(ctx.app).get('/api/v1/admin/dashboard/overview');
    expect(unauth.status).toBe(401);

    // Invalid login returns 401 and logs audit record
    const badLogin = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'root@primeevolves.test', password: 'wrong' });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds
    const goodLogin = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'root@primeevolves.test', password: 'StrongAdminPass!123' });
    expect(goodLogin.status).toBe(200);
    const token = goodLogin.body.token;

    // Dashboard overview returns real DB stats
    const ov = await request(ctx.app)
      .get('/api/v1/admin/dashboard/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(ov.status).toBe(200);
    expect(ov.body.total_users).toBe(0);

    // Logout revokes token
    await request(ctx.app)
      .post('/api/v1/admin/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    const afterLogout = await request(ctx.app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  it('manages users, records status history & audit logs, and protects initial Super Admin', async () => {
    const superAdmin = ctx.adminService.provisionInitialSuperAdmin(
      'root@primeevolves.test',
      'StrongAdminPass!123'
    );
    const login = ctx.adminService.login('root@primeevolves.test', 'StrongAdminPass!123')!;
    ctx.profileService.ensureProfile('u-100');

    const statusRes = await request(ctx.app)
      .patch('/api/v1/admin/users/u-100/status')
      .set('Authorization', `Bearer ${login.token}`)
      .send({ status: 'Suspended', reason: 'Policy review' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.user.account_status).toBe('Suspended');
    expect(statusRes.body.status_history).toHaveLength(1);

    // Initial Super Admin cannot be disabled or demoted
    expect(() =>
      ctx.adminService.updateAdminStatus(superAdmin.id, false, superAdmin.id)
    ).toThrow(/cannot be disabled/i);
    expect(() =>
      ctx.adminService.updateAdminRole(superAdmin.id, 'Admin', superAdmin.id)
    ).toThrow(/cannot be demoted/i);

    const logs = await request(ctx.app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${login.token}`);
    expect(logs.status).toBe(200);
    expect(logs.body.logs.length).toBeGreaterThanOrEqual(2);
  });
});
