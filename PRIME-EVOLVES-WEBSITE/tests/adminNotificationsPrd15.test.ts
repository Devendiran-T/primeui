import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES PRD 15 — Admin Notification & Announcement Management', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
    ctx.profileService.ensureProfile('u-verified');
    ctx.db.prepare("UPDATE user_profiles SET email_verified = 1 WHERE user_id = 'u-verified'").run();
    ctx.profileService.ensureProfile('u-unverified');
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('previews audience counts accurately, sends in-app campaign, prevents duplicate sends, and returns delivery report', async () => {
    const previewAll = await request(ctx.app)
      .get('/api/v1/admin/notifications/audience-preview?audience_type=all_active')
      .set('x-user-role', 'admin');
    expect(previewAll.status).toBe(200);
    expect(previewAll.body.estimated_count).toBe(2);

    const previewVerified = await request(ctx.app)
      .get('/api/v1/admin/notifications/audience-preview?audience_type=verified')
      .set('x-user-role', 'admin');
    expect(previewVerified.body.estimated_count).toBe(1);

    const createRes = await request(ctx.app)
      .post('/api/v1/admin/notifications')
      .set('x-user-role', 'admin')
      .send({
        title: 'Scheduled Maintenance',
        message: 'Platform maintenance begins at 02:00 UTC.',
        category: 'Maintenance Updates',
        channel: 'in_app',
        audience_type: 'verified',
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.campaign.id;

    const sendRes = await request(ctx.app)
      .post(`/api/v1/admin/notifications/${id}/send`)
      .set('x-user-role', 'admin');
    expect(sendRes.status).toBe(200);
    expect(sendRes.body.campaign.status).toBe('Sent');
    expect(sendRes.body.campaign.recipient_count).toBe(1);

    // Duplicate send prevented
    const dupRes = await request(ctx.app)
      .post(`/api/v1/admin/notifications/${id}/send`)
      .set('x-user-role', 'admin');
    expect(dupRes.status).toBe(400);

    const report = await request(ctx.app)
      .get(`/api/v1/admin/notifications/${id}/delivery-report`)
      .set('x-user-role', 'admin');
    expect(report.status).toBe(200);
    expect(report.body.recipients).toHaveLength(1);
    expect(report.body.recipients[0].user_id).toBe('u-verified');
  });

  it('supports scheduling, cancellation, and reusable notification templates', async () => {
    const draft = await request(ctx.app)
      .post('/api/v1/admin/notifications')
      .set('x-user-role', 'admin')
      .send({
        title: 'Upcoming Notice',
        message: 'Details will follow soon.',
        category: 'General Announcement',
        channel: 'in_app',
        audience_type: 'all_active',
      });
    const id = draft.body.campaign.id;

    const sched = await request(ctx.app)
      .post(`/api/v1/admin/notifications/${id}/schedule`)
      .set('x-user-role', 'admin')
      .send({ scheduled_at: '2026-12-20T10:00:00.000Z' });
    expect(sched.status).toBe(200);
    expect(sched.body.campaign.status).toBe('Scheduled');

    const cancel = await request(ctx.app)
      .post(`/api/v1/admin/notifications/${id}/cancel`)
      .set('x-user-role', 'admin');
    expect(cancel.status).toBe(200);
    expect(cancel.body.campaign.status).toBe('Cancelled');

    const tpl = await request(ctx.app)
      .post('/api/v1/admin/notification-templates')
      .set('x-user-role', 'admin')
      .send({
        name: 'Welcome Template',
        subject: 'Welcome to PRIME EVOLVES',
        body: 'Hello {{name}}, welcome aboard.',
        category: 'Account Updates',
        channel: 'in_app',
      });
    expect(tpl.status).toBe(201);
    expect(tpl.body.template.is_active).toBe(true);
  });
});
