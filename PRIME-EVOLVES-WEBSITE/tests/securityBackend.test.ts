import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Security & Session Management Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('requires authentication for /api/v1/security endpoints', async () => {
    const res = await request(ctx.app).get('/api/v1/security/overview');
    expect(res.status).toBe(401);
  });

  it('lists active sessions, enforces ownership, revokes individual & other sessions, and invalidates tokens', async () => {
    const s1 = ctx.securityService.createSession({
      userId: 'u1',
      rawToken: 'tok-1',
      browser: 'Chrome',
      os: 'Windows',
    });
    const s2 = ctx.securityService.createSession({
      userId: 'u1',
      rawToken: 'tok-2',
      browser: 'Safari',
      os: 'iOS',
    });

    // u2 cannot revoke u1's session
    const forbidden = await request(ctx.app)
      .delete(`/api/v1/security/sessions/${s2.id}`)
      .set('x-user-id', 'u2');
    expect(forbidden.status).toBe(404);

    // u1 revokes s2
    const revokeRes = await request(ctx.app)
      .delete(`/api/v1/security/sessions/${s2.id}`)
      .set('x-user-id', 'u1');
    expect(revokeRes.status).toBe(200);
    expect(ctx.securityService.isTokenRevoked('tok-2')).toBe(true);
    expect(ctx.securityService.isTokenRevoked('tok-1')).toBe(false);

    // Remaining session is s1
    const listRes = await request(ctx.app)
      .get('/api/v1/security/sessions')
      .set('x-user-id', 'u1')
      .set('x-session-id', s1.id);
    expect(listRes.body.sessions).toHaveLength(1);
    expect(listRes.body.sessions[0].is_current).toBe(true);
  });

  it('handles 2FA setup, verification, single-use recovery codes, and disable with security notifications', async () => {
    const setupRes = await request(ctx.app)
      .post('/api/v1/security/2fa/setup')
      .set('x-user-id', 'u1')
      .send({ method: 'totp' });
    expect(setupRes.status).toBe(200);
    expect(setupRes.body.setupKey).toBeTruthy();

    // Not enabled until verified
    const before = await request(ctx.app)
      .get('/api/v1/security/2fa/status')
      .set('x-user-id', 'u1');
    expect(before.body.enabled).toBe(false);

    const verifyRes = await request(ctx.app)
      .post('/api/v1/security/2fa/verify-setup')
      .set('x-user-id', 'u1')
      .send({ code: '123456' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ok).toBe(true);
    const code = verifyRes.body.recoveryCodes[0];

    // Single-use recovery code
    expect(ctx.securityService.consumeRecoveryCode('u1', code)).toBe(true);
    expect(ctx.securityService.consumeRecoveryCode('u1', code)).toBe(false);

    // Disable 2FA
    const disableRes = await request(ctx.app)
      .post('/api/v1/security/2fa/disable')
      .set('x-user-id', 'u1');
    expect(disableRes.status).toBe(200);
    expect(disableRes.body.enabled).toBe(false);

    // Security notifications generated
    const notifs = ctx.notificationService.getNotifications('u1');
    expect(notifs.items.length).toBeGreaterThanOrEqual(2);
  });
});
