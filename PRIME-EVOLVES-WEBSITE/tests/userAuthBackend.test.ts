import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Real User Authentication Backend (/api/v1/auth/*)', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('registers a user with scrypt-hashed password, rejects duplicate email, and keeps email_verified false', async () => {
    const reg = await request(ctx.app)
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: 'NAME@Example.com',
        password: 'Prime@123',
      });
    expect(reg.status).toBe(201);
    expect(reg.body.user.email).toBe('name@example.com');
    expect(reg.body.user.email_verified).toBe(false);
    expect(JSON.stringify(reg.body)).not.toContain('password_hash');

    const cred = ctx.db
      .prepare('SELECT password_hash FROM user_credentials LIMIT 1')
      .get() as { password_hash: string };
    expect(cred.password_hash).toContain(':');
    expect(cred.password_hash).not.toContain('Prime@123');

    const dup = await request(ctx.app)
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Other',
        lastName: 'User',
        email: 'name@example.com',
        password: 'Prime@123',
      });
    expect(dup.status).toBe(409);
  });

  it('logs in with HttpOnly cookie (never returning token in body), validates /me, and logs out', async () => {
    await request(ctx.app).post('/api/v1/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'Prime@123',
    });

    const bad = await request(ctx.app)
      .post('/api/v1/auth/login')
      .send({ email: 'jane@example.com', password: 'WrongPassword!' });
    expect(bad.status).toBe(401);
    expect(bad.body.error).toBe('Invalid email or password.');

    const ok = await request(ctx.app)
      .post('/api/v1/auth/login')
      .send({ email: 'jane@example.com', password: 'Prime@123', rememberMe: true });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeUndefined();
    const cookies = ok.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.includes('pe_user_session=') && c.includes('HttpOnly'))).toBe(true);

    const me = await request(ctx.app).get('/api/v1/auth/me').set('Cookie', cookies);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('jane@example.com');

    // User session cannot access Admin Panel
    const adminAttempt = await request(ctx.app)
      .get('/api/v1/admin/dashboard/overview')
      .set('Cookie', cookies);
    expect(adminAttempt.status).toBe(401);

    await request(ctx.app).post('/api/v1/auth/logout').set('Cookie', cookies);
    const afterLogout = await request(ctx.app).get('/api/v1/auth/me').set('Cookie', cookies);
    expect(afterLogout.status).toBe(401);
  });

  it('honestly reports unconfigured email delivery for forgot-password and resend-verification', async () => {
    const forgot = await request(ctx.app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' });
    expect(forgot.status).toBe(503);
    expect(forgot.body.email_provider_configured).toBe(false);

    const resend = await request(ctx.app)
      .post('/api/v1/auth/resend-verification')
      .send({ email: 'nobody@example.com' });
    expect(resend.status).toBe(503);
    expect(resend.body.email_provider_configured).toBe(false);
  });

  it('resets password with valid single-use token, revokes existing sessions, and rejects token reuse', async () => {
    await request(ctx.app).post('/api/v1/auth/register').send({
      firstName: 'Alex',
      lastName: 'Smith',
      email: 'alex@example.com',
      password: 'OldPassword!1',
    });

    const loginRes = await request(ctx.app)
      .post('/api/v1/auth/login')
      .send({ email: 'alex@example.com', password: 'OldPassword!1' });
    const oldCookies = loginRes.headers['set-cookie'] as unknown as string[];

    const rawResetToken = ctx.authService.__createTestResetToken('alex@example.com');

    const badReset = await request(ctx.app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'invalid-token-0000000000', password: 'NewPassword!2' });
    expect(badReset.status).toBe(400);

    const goodReset = await request(ctx.app)
      .post('/api/v1/auth/reset-password')
      .send({ token: rawResetToken, password: 'NewPassword!2' });
    expect(goodReset.status).toBe(200);

    // Consumed token cannot be reused
    const reuseReset = await request(ctx.app)
      .post('/api/v1/auth/reset-password')
      .send({ token: rawResetToken, password: 'AnotherPassword!3' });
    expect(reuseReset.status).toBe(400);

    // Old session must be revoked
    const meOld = await request(ctx.app).get('/api/v1/auth/me').set('Cookie', oldCookies);
    expect(meOld.status).toBe(401);

    // New password works
    const newLogin = await request(ctx.app)
      .post('/api/v1/auth/login')
      .send({ email: 'alex@example.com', password: 'NewPassword!2' });
    expect(newLogin.status).toBe(200);
  });

  it('keeps Admin Panel login completely independent from user authentication', async () => {
    ctx.adminService.provisionInitialSuperAdmin('admin@primeevolves.test', 'StrongAdminPass!123');
    const adminLogin = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@primeevolves.test', password: 'StrongAdminPass!123' });
    expect(adminLogin.status).toBe(200);
    expect(typeof adminLogin.body.token).toBe('string');
  });
});
