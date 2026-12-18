import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';
import { seedMarketDatabase } from '../server/db/seed.js';
import { evaluateMarketSession } from '../server/services/sessionEvaluator.js';

describe('PRIME EVOLVES PRD 02 — Market Engines & Asset Management Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('exposes all six market engines with dedicated providers and separates Live Forex from OTC', async () => {
    const res = await request(ctx.app).get('/api/v1/markets/engines');
    expect(res.status).toBe(200);
    expect(res.body.engines).toHaveLength(6);

    const ids = res.body.engines.map((e: { id: string }) => e.id);
    expect(ids).toEqual(['LIVE_FOREX', 'OTC', 'CRYPTO', 'COMMODITIES', 'STOCKS', 'INDICES']);

    const fx = res.body.engines.find((e: { id: string }) => e.id === 'LIVE_FOREX');
    const otc = res.body.engines.find((e: { id: string }) => e.id === 'OTC');
    expect(fx.provider_id).not.toBe(otc.provider_id);
    expect(fx.is_otc).toBe(false);
    expect(otc.is_otc).toBe(true);
    expect(fx.total_assets).toBe(10);
  });

  it('seeds idempotently without overwriting existing asset records', () => {
    ctx.db.prepare("UPDATE assets SET name = 'Custom Euro Name' WHERE id = 'fx-eur-usd'").run();
    const secondRun = seedMarketDatabase(ctx.db);
    expect(secondRun.assetsInserted).toBe(0);
    expect(secondRun.providersInserted).toBe(0);

    const row = ctx.db.prepare("SELECT name FROM assets WHERE id = 'fx-eur-usd'").get() as { name: string };
    expect(row.name).toBe('Custom Euro Name');
  });

  it('searches assets by symbol, name, currency, and company name (case-insensitive)', async () => {
    const btc = await request(ctx.app).get('/api/v1/markets/assets/search?q=btc');
    expect(btc.status).toBe(200);
    expect(btc.body.assets.some((a: { symbol: string }) => a.symbol === 'BTC/USD')).toBe(true);

    const gold = await request(ctx.app).get('/api/v1/markets/assets/search?q=Gold');
    expect(gold.status).toBe(200);
    expect(gold.body.assets.some((a: { symbol: string }) => a.symbol === 'XAU/USD')).toBe(true);

    const apple = await request(ctx.app).get('/api/v1/markets/assets/search?q=Apple');
    expect(apple.status).toBe(200);
    expect(apple.body.assets.some((a: { symbol: string }) => a.symbol === 'AAPL')).toBe(true);

    const euro = await request(ctx.app).get('/api/v1/markets/assets/search?q=euro');
    expect(euro.status).toBe(200);
    expect(euro.body.assets.some((a: { symbol: string }) => a.symbol === 'EUR/USD')).toBe(true);
    expect(euro.body.assets.length).toBeGreaterThanOrEqual(3);
  });

  it('filters assets by category and validates invalid categories', async () => {
    const cryptoRes = await request(ctx.app).get('/api/v1/markets/assets/category/CRYPTO');
    expect(cryptoRes.status).toBe(200);
    expect(cryptoRes.body.assets).toHaveLength(8);
    expect(cryptoRes.body.assets.every((a: { category: string }) => a.category === 'CRYPTO')).toBe(true);

    const invalidRes = await request(ctx.app).get('/api/v1/markets/assets/category/INVALID');
    expect(invalidRes.status).toBe(400);
  });

  it('selects an asset, persists recently selected without duplicates, and returns provider readiness', async () => {
    const sel1 = await request(ctx.app)
      .post('/api/v1/markets/assets/select')
      .send({ asset_id: 'crypto-btc-usd' });
    expect(sel1.status).toBe(200);
    expect(sel1.body.asset.symbol).toBe('BTC/USD');
    expect(sel1.body.providerData.chartReady).toBe(true);
    expect(sel1.body.providerData.status).toBe('AVAILABLE');

    await request(ctx.app)
      .post('/api/v1/markets/assets/select')
      .send({ asset_id: 'otc-eur-usd' });

    // Re-select BTC/USD — should not create a duplicate
    await request(ctx.app)
      .post('/api/v1/markets/assets/select')
      .send({ asset_id: 'crypto-btc-usd' });

    const recentRes = await request(ctx.app).get('/api/v1/markets/recently-selected');
    expect(recentRes.status).toBe(200);
    expect(recentRes.body.assets).toHaveLength(2);
    expect(recentRes.body.assets[0].id).toBe('crypto-btc-usd');
    expect(recentRes.body.assets[1].id).toBe('otc-eur-usd');
  });

  it('reports UNAVAILABLE and PROVIDER ERROR when provider is down or unauthorized', async () => {
    ctx.providerManager.updateProviderStatus('crypto-exchange-feed', 'ERROR', {
      lastError: 'Upstream WebSocket timeout',
    });

    const statusRes = await request(ctx.app).get('/api/v1/markets/assets/crypto-btc-usd/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.status).toBe('PROVIDER ERROR');
    expect(statusRes.body.status_reason).toContain('Upstream WebSocket timeout');

    ctx.providerManager.updateProviderStatus('otc-prime-feed', 'CONNECTED', {
      isAuthorized: 0,
    });
    const otcStatus = await request(ctx.app).get('/api/v1/markets/assets/otc-eur-usd/status');
    expect(otcStatus.status).toBe(200);
    expect(otcStatus.body.status).toBe('UNAVAILABLE');
  });

  it('evaluates MARKET CLOSED accurately based on UTC trading sessions', () => {
    // Saturday 12:00 UTC -> Live Forex 24/5 must be closed, Crypto 24/7 must be open
    const saturday = new Date('2026-12-12T12:00:00Z');
    const fxSession = evaluateMarketSession(
      { mode: '24/5', timezone: 'UTC', description: 'Sun 22:00 UTC – Fri 22:00 UTC' },
      saturday
    );
    expect(fxSession.isOpen).toBe(false);

    const cryptoSession = evaluateMarketSession(
      { mode: '24/7', timezone: 'UTC', description: '24/7' },
      saturday
    );
    expect(cryptoSession.isOpen).toBe(true);

    // US Equities outside 14:30-21:00 UTC on Monday -> closed
    const mondayMorningUtc = new Date('2026-12-14T10:00:00Z');
    const stockClosed = evaluateMarketSession(
      {
        mode: 'US_EQUITIES',
        timezone: 'UTC',
        description: 'Mon-Fri 14:30-21:00 UTC',
        openUtc: '14:30',
        closeUtc: '21:00',
        activeDays: [1, 2, 3, 4, 5],
      },
      mondayMorningUtc
    );
    expect(stockClosed.isOpen).toBe(false);
  });

  it('validates POST /assets/select and 404s on unknown assets', async () => {
    const badBody = await request(ctx.app).post('/api/v1/markets/assets/select').send({});
    expect(badBody.status).toBe(400);

    const notFound = await request(ctx.app)
      .post('/api/v1/markets/assets/select')
      .send({ asset_id: 'does-not-exist' });
    expect(notFound.status).toBe(404);
  });
});
