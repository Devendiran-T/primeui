import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES PRD 14 — Admin Support & Customer Management', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
    ctx.adminService.provisionInitialSuperAdmin('lead@primeevolves.test', 'LeadAdminPass!123');
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('supports assignment, private internal notes, escalation, resolve, reopen, and dashboard/analytics', async () => {
    const created = ctx.supportService.createTicket({
      userId: 'cust-1',
      fullName: 'Customer One',
      email: 'cust1@example.com',
      subject: 'Account verification help',
      category: 'Account Issues',
      priority: 'Normal',
      message: 'Please assist with reviewing my verification status.',
    });
    const ticketId = created.ticket.id;

    // Assign
    const assignRes = await request(ctx.app)
      .post(`/api/v1/admin/support/tickets/${ticketId}/assign`)
      .set('x-user-role', 'admin')
      .set('x-user-id', 'admin-1')
      .send({ agent_id: 'agent-1' });
    expect(assignRes.status).toBe(201);

    // Add internal note
    const noteRes = await request(ctx.app)
      .post(`/api/v1/admin/support/tickets/${ticketId}/internal-notes`)
      .set('x-user-role', 'admin')
      .send({ note: 'Internal check passed.' });
    expect(noteRes.status).toBe(201);

    // Customer endpoint MUST NOT expose internal notes
    const custView = await request(ctx.app)
      .get(`/api/v1/support/tickets/${ticketId}`)
      .set('x-user-id', 'cust-1');
    expect(custView.status).toBe(200);
    expect(custView.body.internal_notes).toBeUndefined();

    // Admin view DOES include internal notes & assignments
    const adminView = await request(ctx.app)
      .get(`/api/v1/admin/support/tickets/${ticketId}`)
      .set('x-user-role', 'admin');
    expect(adminView.status).toBe(200);
    expect(adminView.body.internal_notes).toHaveLength(1);
    expect(adminView.body.assignments).toHaveLength(1);

    // Escalate
    const escRes = await request(ctx.app)
      .post(`/api/v1/admin/support/tickets/${ticketId}/escalate`)
      .set('x-user-role', 'admin')
      .send({ reason: 'VIP review', escalated_to_role: 'Super Admin', explanation: 'Needs approval' });
    expect(escRes.status).toBe(201);

    // Resolve & Reopen
    const resolveRes = await request(ctx.app)
      .post(`/api/v1/admin/support/tickets/${ticketId}/resolve`)
      .set('x-user-role', 'admin');
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.ticket.status).toBe('Resolved');

    const reopenRes = await request(ctx.app)
      .post(`/api/v1/admin/support/tickets/${ticketId}/reopen`)
      .set('x-user-role', 'admin');
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.ticket.status).toBe('Open');

    // Dashboard & Analytics
    const dash = await request(ctx.app)
      .get('/api/v1/admin/support/dashboard')
      .set('x-user-role', 'admin');
    expect(dash.status).toBe(200);
    expect(dash.body.total_tickets).toBe(1);
    expect(dash.body.escalated_tickets).toBe(1);

    const agents = await request(ctx.app)
      .get('/api/v1/admin/support/agents')
      .set('x-user-role', 'admin');
    expect(agents.status).toBe(200);
    expect(agents.body.agents.length).toBeGreaterThanOrEqual(1);

    const analytics = await request(ctx.app)
      .get('/api/v1/admin/support/analytics')
      .set('x-user-role', 'admin');
    expect(analytics.status).toBe(200);
    expect(analytics.body.total_tickets).toBe(1);
  });
});
