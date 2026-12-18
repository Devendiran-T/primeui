import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — User Profile & Account Verification Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('requires authentication for /api/v1/profile', async () => {
    const res = await request(ctx.app).get('/api/v1/profile');
    expect(res.status).toBe(401);
  });

  it('retrieves, updates profile, checks duplicate username/phone, and updates preferences', async () => {
    const init = await request(ctx.app)
      .get('/api/v1/profile')
      .set('x-user-id', 'u1');
    expect(init.status).toBe(200);
    expect(init.body.verification.status).toBe('Not Started');

    const upd = await request(ctx.app)
      .put('/api/v1/profile')
      .set('x-user-id', 'u1')
      .send({
        full_name: 'Alex Mercer',
        username: 'alexm',
        phone: '+14155550123',
        country: 'USA',
      });
    expect(upd.status).toBe(200);
    expect(upd.body.profile.username).toBe('alexm');

    // Duplicate username rejected for u2
    const dup = await request(ctx.app)
      .put('/api/v1/profile')
      .set('x-user-id', 'u2')
      .send({ full_name: 'Other User', username: 'alexm' });
    expect(dup.status).toBe(409);

    // Preferences update persists
    const pref = await request(ctx.app)
      .put('/api/v1/profile/preferences')
      .set('x-user-id', 'u1')
      .send({ timezone: 'Asia/Kolkata', email_notifications: false });
    expect(pref.status).toBe(200);
    expect(pref.body.preferences.timezone).toBe('Asia/Kolkata');
    expect(pref.body.preferences.email_notifications).toBe(false);
  });

  it('honestly returns 503 when email/SMS providers are unconfigured and verifies valid tokens', async () => {
    const emailUnavail = await request(ctx.app)
      .post('/api/v1/profile/email/resend-verification')
      .set('x-user-id', 'u1');
    expect(emailUnavail.status).toBe(503);

    const smsUnavail = await request(ctx.app)
      .post('/api/v1/profile/phone/request-otp')
      .set('x-user-id', 'u1')
      .send({ phone: '+14155550199' });
    expect(smsUnavail.status).toBe(503);

    // Email token lifecycle (single-use)
    const { token } = ctx.profileService.createEmailVerificationToken('u1');
    const okVerify = await request(ctx.app)
      .post('/api/v1/profile/email/verify')
      .set('x-user-id', 'u1')
      .send({ token });
    expect(okVerify.status).toBe(200);
    expect(okVerify.body.verified).toBe(true);

    // Token reuse rejected
    const reuse = await request(ctx.app)
      .post('/api/v1/profile/email/verify')
      .set('x-user-id', 'u1')
      .send({ token });
    expect(reuse.status).toBe(400);
  });

  it('validates password change and updates password_updated_at', async () => {
    const mismatch = await request(ctx.app)
      .post('/api/v1/profile/change-password')
      .set('x-user-id', 'u1')
      .send({ newPassword: 'Password123!', confirmPassword: 'OtherPassword!' });
    expect(mismatch.status).toBe(400);

    const ok = await request(ctx.app)
      .post('/api/v1/profile/change-password')
      .set('x-user-id', 'u1')
      .send({ newPassword: 'Password123!', confirmPassword: 'Password123!' });
    expect(ok.status).toBe(200);
    expect(ok.body.password_updated_at).toBeTruthy();
  });
});
