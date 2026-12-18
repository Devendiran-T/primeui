import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES PRD 17 — Broker Management System', () => {
  let ctx: AppContext;
  let adminToken: string;

  beforeEach(async () => {
    ctx = createMarketApp({ dbPath: ':memory:' });
    ctx.adminService.provisionInitialSuperAdmin(
      'broker-admin@primeevolves.test',
      'StrongBrokerAdmin!123'
    );
    const loginRes = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'broker-admin@primeevolves.test',
        password: 'StrongBrokerAdmin!123',
      });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.token;
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(ctx.app).get('/api/v1/admin/brokers');
    expect(res.status).toBe(401);
  });

  it('registers brokers, rejects duplicate codes with 409, and initializes default capabilities as Not Reviewed', async () => {
    const createRes = await request(ctx.app)
      .post('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'sample_lp',
        display_name: 'Sample Liquidity Partner',
        integration_type: 'REST API',
        regions: 'EU, UK',
        currencies: 'USD, EUR',
        description: 'Configuration record for evaluation only.',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.broker.code).toBe('SAMPLE_LP');
    expect(createRes.body.broker.status).toBe('Pending');
    expect(createRes.body.broker.connection_status).toBe('Not Configured');

    const brokerId = createRes.body.broker.id;

    // Duplicate code returns 409
    const dupRes = await request(ctx.app)
      .post('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'sample_lp',
        display_name: 'Duplicate LP',
      });
    expect(dupRes.status).toBe(409);

    // Default capabilities initialized as Not Reviewed
    const capsRes = await request(ctx.app)
      .get(`/api/v1/admin/brokers/${brokerId}/capabilities`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(capsRes.status).toBe(200);
    expect(capsRes.body.capabilities.length).toBeGreaterThanOrEqual(6);
    expect(capsRes.body.capabilities.every((c: { status: string }) => c.status === 'Not Reviewed')).toBe(true);
  });

  it('updates details, transitions status (enable, disable, archive), and never deletes records', async () => {
    const createRes = await request(ctx.app)
      .post('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'cfg_01', display_name: 'Initial Name' });
    const brokerId = createRes.body.broker.id;

    const patchRes = await request(ctx.app)
      .patch(`/api/v1/admin/brokers/${brokerId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ display_name: 'Updated Name', notes: 'Reviewed docs' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.broker.display_name).toBe('Updated Name');
    expect(patchRes.body.broker.notes).toBe('Reviewed docs');

    const enableRes = await request(ctx.app)
      .post(`/api/v1/admin/brokers/${brokerId}/enable`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(enableRes.status).toBe(200);
    expect(enableRes.body.broker.status).toBe('Active');

    const disableRes = await request(ctx.app)
      .post(`/api/v1/admin/brokers/${brokerId}/disable`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(disableRes.status).toBe(200);
    expect(disableRes.body.broker.status).toBe('Disabled');
    expect(disableRes.body.broker.connection_status).toBe('Disabled');

    const archiveRes = await request(ctx.app)
      .post(`/api/v1/admin/brokers/${brokerId}/archive`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.broker.status).toBe('Archived');

    const listRes = await request(ctx.app)
      .get('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.summary.total).toBe(1);
    expect(listRes.body.summary.archived).toBe(1);
  });

  it('configures markets and capabilities, runs honest connection test, and records activity logs', async () => {
    const createRes = await request(ctx.app)
      .post('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'mkt_01', display_name: 'Market Test Broker' });
    const brokerId = createRes.body.broker.id;

    // Markets configuration
    const putMarkets = await request(ctx.app)
      .put(`/api/v1/admin/brokers/${brokerId}/markets`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        markets: [
          { market_category: 'Forex', availability_status: 'Planned', notes: 'Pending PRD 18' },
          { market_category: 'Cryptocurrency', availability_status: 'Unavailable' },
          { market_category: 'InvalidCategory', availability_status: 'Available' },
        ],
      });
    expect(putMarkets.status).toBe(200);
    expect(putMarkets.body.markets).toHaveLength(2);

    const getMarkets = await request(ctx.app)
      .get(`/api/v1/admin/brokers/${brokerId}/markets`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(getMarkets.status).toBe(200);
    expect(getMarkets.body.markets.some((m: { market_category: string }) => m.market_category === 'Forex')).toBe(true);

    // Capabilities update
    const putCaps = await request(ctx.app)
      .put(`/api/v1/admin/brokers/${brokerId}/capabilities`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        capabilities: [
          { capability: 'Market data access', status: 'Under Testing' },
          { capability: 'Order execution support', status: 'Unsupported' },
        ],
      });
    expect(putCaps.status).toBe(200);
    const marketDataCap = putCaps.body.capabilities.find(
      (c: { capability: string }) => c.capability === 'Market data access'
    );
    expect(marketDataCap.status).toBe('Under Testing');

    // Honest connection test (never reports Connected)
    const testConn = await request(ctx.app)
      .post(`/api/v1/admin/brokers/${brokerId}/connection-test`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(testConn.status).toBe(200);
    expect(testConn.body.connection_status).toBe('Not Configured');
    expect(testConn.body.connection_status).not.toBe('Connected');
    expect(testConn.body.checks).toHaveLength(1);
    expect(testConn.body.checks[0].status).toBe('Not Configured');

    const getConn = await request(ctx.app)
      .get(`/api/v1/admin/brokers/${brokerId}/connection-status`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(getConn.status).toBe(200);
    expect(getConn.body.connection_status).toBe('Not Configured');

    // Activity logs
    const logsRes = await request(ctx.app)
      .get(`/api/v1/admin/brokers/${brokerId}/logs`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    const events = logsRes.body.logs.map((l: { event_type: string }) => l.event_type);
    expect(events).toContain('REGISTERED');
    expect(events).toContain('MARKETS_UPDATED');
    expect(events).toContain('CAPABILITIES_UPDATED');
    expect(events).toContain('CONNECTION_TEST');
  });
});
