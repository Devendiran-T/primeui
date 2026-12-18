import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';
import type { BrokerAdapter } from '../server/integrations/brokerAdapter.js';

function createMockTestAdapter(overrides?: Partial<BrokerAdapter>): BrokerAdapter {
  return {
    code: 'MOCK_LP',
    capabilities: {
      market_data: true,
      assets: true,
      account_info: true,
      trade_history: false,
      order_execution: false,
    },
    connect: async () => ({
      connected: true,
      external_ref: 'ext-conn-01',
      provider_timestamp: '2026-12-15T10:00:00.000Z',
    }),
    disconnect: async () => undefined,
    healthCheck: async () => ({
      ok: true,
      external_ref: 'ext-hc-01',
      provider_timestamp: '2026-12-15T10:01:00.000Z',
    }),
    getSupportedAssets: async () => ({
      assets: [
        { symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'Forex', tradable: true, external_ref: 'FX-1' },
      ],
      provider_timestamp: '2026-12-15T10:02:00.000Z',
      external_ref: 'ext-assets-01',
    }),
    getMarketData: async (symbol: string) => ({
      market_data: {
        symbol,
        bid: 1.0842,
        ask: 1.0844,
        last_price: 1.0843,
        market_available: true,
        provider_timestamp: '2026-12-15T10:03:00.000Z',
      },
      provider_timestamp: '2026-12-15T10:03:00.000Z',
      external_ref: 'ext-md-01',
    }),
    getAccountInfo: async (userId: string) => ({
      account: {
        external_account_id: `broker-acc-${userId}`,
        status: 'Active',
        currency: 'USD',
        available_balance: 500,
        account_type: 'Standard',
        source_note: 'external_broker_account',
      },
      provider_timestamp: '2026-12-15T10:04:00.000Z',
      external_ref: 'ext-acc-01',
    }),
    ...overrides,
  };
}

describe('PRIME EVOLVES PRD 18 — Broker API Integration Framework', () => {
  let ctx: AppContext;
  let adminToken: string;
  let brokerId: string;

  beforeEach(async () => {
    ctx = createMarketApp({
      dbPath: ':memory:',
      brokerIntegrationOptions: {
        timeoutMs: 80,
        rateLimitMaxPerMinute: 3,
        circuitFailureThreshold: 2,
        circuitCooldownMs: 10_000,
      },
    });
    ctx.adminService.provisionInitialSuperAdmin(
      'int-admin@primeevolves.test',
      'StrongIntAdmin!123'
    );
    const loginRes = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'int-admin@primeevolves.test',
        password: 'StrongIntAdmin!123',
      });
    adminToken = loginRes.body.token;

    const createBrokerRes = await request(ctx.app)
      .post('/api/v1/admin/brokers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'MOCK_LP', display_name: 'Mock LP (Test Only)' });
    brokerId = createBrokerRes.body.broker.id;
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('rejects unauthenticated admin integration endpoints with 401 and keeps unconfigured brokers honest', async () => {
    const unauth = await request(ctx.app).get('/api/v1/admin/broker-integrations/metrics');
    expect(unauth.status).toBe(401);

    const statusRes = await request(ctx.app)
      .get(`/api/v1/admin/broker-integrations/${brokerId}/status`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.adapter_registered).toBe(false);
    expect(statusRes.body.connection_status).toBe('Not Configured');

    const connRes = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/connect`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(connRes.status).toBe(503);
    expect(connRes.body.error_code).toBe('ADAPTER_NOT_CONFIGURED');
  });

  it('encrypts credentials at rest, masks secrets in API responses, and runs lifecycle with test adapter', async () => {
    const secretVal = 'super-secret-api-key-9999';
    const saveCredRes = await request(ctx.app)
      .put(`/api/v1/admin/broker-integrations/${brokerId}/credentials`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        environment: 'sandbox',
        auth_method: 'api_key',
        key_label: 'Sandbox Key',
        api_key: secretVal,
        api_secret: 'another-private-secret-1234',
        base_url: 'https://sandbox.example.test',
      });
    expect(saveCredRes.status).toBe(200);
    expect(JSON.stringify(saveCredRes.body)).not.toContain(secretVal);
    expect(saveCredRes.body.credentials[0].masked_preview).toContain('9999');

    // Verify encrypted at rest in SQLite
    const dbRow = ctx.db
      .prepare('SELECT encrypted_payload FROM broker_api_credentials WHERE broker_id = ?')
      .get(brokerId) as { encrypted_payload: string };
    expect(dbRow.encrypted_payload).not.toContain(secretVal);

    // Reject insecure HTTP URL for production
    const insecureProd = await request(ctx.app)
      .put(`/api/v1/admin/broker-integrations/${brokerId}/credentials`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        environment: 'production',
        auth_method: 'api_key',
        api_key: 'prod-key-1111',
        base_url: 'http://insecure.example.test',
      });
    expect(insecureProd.status).toBe(400);

    // Register test-only mock adapter
    ctx.adapterRegistry.register(createMockTestAdapter());

    const connRes = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/connect`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(connRes.status).toBe(200);
    expect(connRes.body.status).toBe('ok');
    expect(connRes.body.data.connection_status).toBe('Connected');

    const hcRes = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/health-check`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(hcRes.status).toBe(200);
    expect(hcRes.body.data.ok).toBe(true);

    const capsRes = await request(ctx.app)
      .get(`/api/v1/admin/broker-integrations/${brokerId}/capabilities`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(capsRes.status).toBe(200);
    expect(capsRes.body.order_execution_policy).toBe('disabled_by_default');
    expect(capsRes.body.capabilities.order_execution).toBe(false);

    const discRes = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/disconnect`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(discRes.status).toBe(200);
    expect(discRes.body.data.connection_status).toBe('Disconnected');
  });

  it('normalizes assets, market data, enforces account auth, and enforces rate limits', async () => {
    ctx.adapterRegistry.register(createMockTestAdapter());

    // Account endpoint requires authentication
    const unauthAcc = await request(ctx.app).get(`/api/v1/broker-integrations/${brokerId}/account`);
    expect(unauthAcc.status).toBe(401);

    const assetsRes = await request(ctx.app).get(`/api/v1/broker-integrations/${brokerId}/assets`);
    expect(assetsRes.status).toBe(200);
    expect(assetsRes.body.operation).toBe('get_supported_assets');
    expect(assetsRes.body.data.assets[0].symbol).toBe('EUR/USD');

    const mdRes = await request(ctx.app).get(
      `/api/v1/broker-integrations/${brokerId}/market-data?symbol=EUR/USD`
    );
    expect(mdRes.status).toBe(200);
    expect(mdRes.body.data.symbol).toBe('EUR/USD');
    expect(mdRes.body.provider_timestamp).toBe('2026-12-15T10:03:00.000Z');

    const accRes = await request(ctx.app)
      .get(`/api/v1/broker-integrations/${brokerId}/account`)
      .set('x-user-id', 'u-101');
    expect(accRes.status).toBe(200);
    expect(accRes.body.data.source_note).toBe('external_broker_account');

    // 4th request in same minute exceeds test rateLimitMaxPerMinute=3
    const rlRes = await request(ctx.app).get(`/api/v1/broker-integrations/${brokerId}/assets`);
    expect(rlRes.status).toBe(429);
    expect(rlRes.body.error_code).toBe('RATE_LIMITED');
  });

  it('handles provider timeouts, opens circuit breaker after repeated failures, and records metrics/logs', async () => {
    ctx.adapterRegistry.register(
      createMockTestAdapter({
        healthCheck: () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ ok: true, provider_timestamp: new Date().toISOString() }), 250)
          ),
      })
    );

    const fail1 = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/health-check`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(fail1.status).toBe(503);
    expect(fail1.body.error_code).toBe('PROVIDER_TIMEOUT');

    await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/health-check`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });

    // Circuit breaker should now be open (threshold = 2)
    const openRes = await request(ctx.app)
      .post(`/api/v1/admin/broker-integrations/${brokerId}/health-check`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ environment: 'sandbox' });
    expect(openRes.body.error_code).toBe('CIRCUIT_OPEN');

    const metricsRes = await request(ctx.app)
      .get('/api/v1/admin/broker-integrations/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.requests.timeout).toBeGreaterThanOrEqual(2);
    expect(metricsRes.body.requests.circuit_open).toBeGreaterThanOrEqual(1);

    const logsRes = await request(ctx.app)
      .get('/api/v1/admin/broker-integrations/logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.logs.length).toBeGreaterThanOrEqual(3);
  });
});
