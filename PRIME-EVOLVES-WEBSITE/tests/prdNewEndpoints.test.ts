import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createMarketApp } from '../server/app.js';

describe('PRIME EVOLVES — Assistant, Account Dashboard, Education & Public Brokers APIs', () => {
  it('serves Prime Assistant knowledge-base responses without fabricating live AI', async () => {
    const { app } = createMarketApp({ dbPath: ':memory:' });

    const statusRes = await request(app).get('/api/v1/assistant/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.ok).toBe(true);

    const badRes = await request(app).post('/api/v1/assistant/chat').send({ message: '   ' });
    expect(badRes.status).toBe(400);

    const chatRes = await request(app)
      .post('/api/v1/assistant/chat')
      .send({ message: 'Explain CALL and PUT in binary trading' });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.reply).toContain('CALL');
    expect(chatRes.body.reply).toContain('PUT');
    expect(['knowledge_base', 'live_ai']).toContain(chatRes.body.mode);
  });

  it('protects /api/v1/account/* and returns authenticated user profile, activity, and notifications', async () => {
    const { app } = createMarketApp({ dbPath: ':memory:' });

    const unauth = await request(app).get('/api/v1/account/profile');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Dashboard',
      lastName: 'Tester',
      email: 'dash-tester@primeevolves.test',
      password: 'StrongPassword#2026',
    });
    expect(reg.status).toBe(201);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'dash-tester@primeevolves.test',
      password: 'StrongPassword#2026',
    });
    expect(login.status).toBe(200);
    const cookie = login.headers['set-cookie'];

    const profileRes = await request(app).get('/api/v1/account/profile').set('Cookie', cookie);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.email).toBe('dash-tester@primeevolves.test');
    expect(profileRes.body.fullName).toBe('Dashboard Tester');

    const activityRes = await request(app).get('/api/v1/account/activity').set('Cookie', cookie);
    expect(activityRes.status).toBe(200);
    expect(Array.isArray(activityRes.body.items)).toBe(true);
    expect(activityRes.body.items.length).toBeGreaterThan(0);

    const notifRes = await request(app).get('/api/v1/account/notifications').set('Cookie', cookie);
    expect(notifRes.status).toBe(200);
    expect(Array.isArray(notifRes.body.items)).toBe(true);
  });

  it('serves binary trading education topics and enabled public brokers', async () => {
    const { app, adminService, brokerService } = createMarketApp({ dbPath: ':memory:' });

    const eduRes = await request(app).get('/api/v1/education/topics');
    expect(eduRes.status).toBe(200);
    expect(eduRes.body.platformType).toBe('binary-trading');
    expect(eduRes.body.topics.length).toBeGreaterThanOrEqual(6);

    const emptyBrokers = await request(app).get('/api/v1/brokers');
    expect(emptyBrokers.status).toBe(200);
    expect(emptyBrokers.body.brokers).toEqual([]);

    const admin = adminService.provisionInitialSuperAdmin(
      'broker-pub@primeevolves.test',
      'StrongPassword#2026'
    );
    const created = brokerService.createBroker(
      { code: 'PRIME-TEST', display_name: 'Prime Test Broker' },
      admin.id
    ) as { id: string };
    brokerService.setBrokerStatus(created.id, 'Active', admin.id);

    const pubBrokers = await request(app).get('/api/v1/brokers');
    expect(pubBrokers.status).toBe(200);
    expect(pubBrokers.body.brokers).toHaveLength(1);
    expect(pubBrokers.body.brokers[0].display_name).toBe('Prime Test Broker');
  });
});
