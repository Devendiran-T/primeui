import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Notification Management Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('requires authentication and isolates notifications by user ownership', async () => {
    const unauth = await request(ctx.app).get('/api/v1/notifications');
    expect(unauth.status).toBe(401);

    const n1 = ctx.notificationService.createNotification({
      userId: 'user-1',
      category: 'Account',
      title: 'Welcome',
      message: 'Account created.',
    });

    const u1List = await request(ctx.app)
      .get('/api/v1/notifications')
      .set('x-user-id', 'user-1');
    expect(u1List.status).toBe(200);
    expect(u1List.body.unreadCount).toBe(1);

    // user-2 cannot read or delete user-1's notification
    const u2Get = await request(ctx.app)
      .get(`/api/v1/notifications/${n1.id}`)
      .set('x-user-id', 'user-2');
    expect(u2Get.status).toBe(404);

    // user-1 marks read and deletes
    const readRes = await request(ctx.app)
      .patch(`/api/v1/notifications/${n1.id}/read`)
      .set('x-user-id', 'user-1');
    expect(readRes.status).toBe(200);
    expect(readRes.body.unreadCount).toBe(0);

    const delRes = await request(ctx.app)
      .delete(`/api/v1/notifications/${n1.id}`)
      .set('x-user-id', 'user-1');
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  it('keeps security_enabled locked true and email_enabled false when email provider unconfigured', async () => {
    const res = await request(ctx.app)
      .put('/api/v1/notifications/preferences')
      .set('x-user-id', 'user-1')
      .send({ security_enabled: false, email_enabled: true, support_enabled: false });
    expect(res.status).toBe(200);
    expect(res.body.preferences.security_enabled).toBe(true);
    expect(res.body.preferences.email_enabled).toBe(false);
    expect(res.body.preferences.support_enabled).toBe(false);
  });

  it('enforces admin RBAC for announcements and publishes to public endpoint', async () => {
    const forbidden = await request(ctx.app)
      .post('/api/v1/admin/announcements')
      .send({ title: 'Test', content: 'Content here' });
    expect(forbidden.status).toBe(403);

    const draft = await request(ctx.app)
      .post('/api/v1/admin/announcements')
      .set('x-user-role', 'admin')
      .send({ title: 'Maintenance Window', content: 'Scheduled platform update.' });
    expect(draft.status).toBe(201);
    const id = draft.body.announcement.id;

    // Draft is not visible publicly
    const pubBefore = await request(ctx.app).get('/api/v1/announcements');
    expect(pubBefore.body.announcements).toHaveLength(0);

    // Publish
    const pubRes = await request(ctx.app)
      .post(`/api/v1/admin/announcements/${id}/publish`)
      .set('x-user-role', 'admin');
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.announcement.status).toBe('published');

    const pubAfter = await request(ctx.app).get('/api/v1/announcements');
    expect(pubAfter.body.announcements).toHaveLength(1);
  });
});
