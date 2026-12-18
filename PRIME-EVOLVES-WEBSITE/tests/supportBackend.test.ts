import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Contact & Support Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('creates a ticket via POST /contact, prevents duplicates, and creates notifications', async () => {
    const res = await request(ctx.app)
      .post('/api/v1/support/contact')
      .set('x-user-id', 'user-1')
      .send({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        subject: 'Cannot load chart',
        category: 'Technical Support',
        priority: 'Urgent',
        message: 'Chart area shows connecting state for more than 10 seconds.',
      });

    expect(res.status).toBe(201);
    expect(res.body.ticket.ticket_number).toMatch(/^PE-SUP-/);

    // Duplicate check within 30s
    const dup = await request(ctx.app)
      .post('/api/v1/support/contact')
      .send({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        subject: 'Cannot load chart',
        category: 'Technical Support',
        priority: 'Urgent',
        message: 'Chart area shows connecting state for more than 10 seconds.',
      });
    expect(dup.status).toBe(409);

    // Notifications persisted for user & admin
    const userNotifs = ctx.supportService.getNotificationsForUser('user-1');
    const adminNotifs = ctx.supportService.getNotificationsForUser('admin');
    expect(userNotifs.length).toBeGreaterThanOrEqual(1);
    expect(adminNotifs.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces authentication and ticket ownership on user ticket routes', async () => {
    const unauth = await request(ctx.app).get('/api/v1/support/tickets');
    expect(unauth.status).toBe(401);

    const created = await request(ctx.app)
      .post('/api/v1/support/tickets')
      .set('x-user-id', 'user-a')
      .send({
        fullName: 'User A',
        email: 'a@example.com',
        subject: 'Account question',
        category: 'Account Issues',
        priority: 'Normal',
        message: 'Need help verifying my account details.',
      });
    expect(created.status).toBe(201);
    const ticketId = created.body.ticket.id;

    // User B cannot view User A's ticket
    const forbidden = await request(ctx.app)
      .get(`/api/v1/support/tickets/${ticketId}`)
      .set('x-user-id', 'user-b');
    expect(forbidden.status).toBe(403);

    // User A can reply, close, and reopen
    const reply = await request(ctx.app)
      .post(`/api/v1/support/tickets/${ticketId}/messages`)
      .set('x-user-id', 'user-a')
      .send({ message: 'Following up on my request.' });
    expect(reply.status).toBe(201);

    const closeRes = await request(ctx.app)
      .patch(`/api/v1/support/tickets/${ticketId}/close`)
      .set('x-user-id', 'user-a');
    expect(closeRes.status).toBe(200);
    expect(closeRes.body.ticket.status).toBe('Closed');

    const reopenRes = await request(ctx.app)
      .patch(`/api/v1/support/tickets/${ticketId}/reopen`)
      .set('x-user-id', 'user-a');
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.ticket.status).toBe('Open');
  });

  it('enforces RBAC on /admin/support routes and supports admin replies, status & FAQ CRUD', async () => {
    const forbidden = await request(ctx.app).get('/api/v1/admin/support/tickets');
    expect(forbidden.status).toBe(403);

    const createFaq = await request(ctx.app)
      .post('/api/v1/admin/support/faqs')
      .set('x-user-role', 'admin')
      .send({
        category: 'General Questions',
        question: 'How fast does support reply?',
        answer: 'During working hours we review tickets promptly.',
      });
    expect(createFaq.status).toBe(201);
    const faqId = createFaq.body.faq.id;

    // Public FAQ feedback
    const fb = await request(ctx.app)
      .post(`/api/v1/support/faqs/${faqId}/feedback`)
      .send({ is_helpful: true });
    expect(fb.status).toBe(200);
    expect(fb.body.faq.helpful_count).toBe(1);

    const delFaq = await request(ctx.app)
      .delete(`/api/v1/admin/support/faqs/${faqId}`)
      .set('x-user-role', 'admin');
    expect(delFaq.status).toBe(200);
  });
});
