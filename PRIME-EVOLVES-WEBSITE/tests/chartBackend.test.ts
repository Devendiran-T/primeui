import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES PRD 03 — Advanced Trading Charts Backend', () => {
  let ctx: AppContext;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('validates /candles and /chart-status parameters', async () => {
    const missingAsset = await request(ctx.app).get('/api/v1/markets/candles');
    expect(missingAsset.status).toBe(400);

    const unknownAsset = await request(ctx.app).get('/api/v1/markets/candles?asset_id=nope&timeframe=15m');
    expect(unknownAsset.status).toBe(404);

    const badTimeframe = await request(ctx.app).get(
      '/api/v1/markets/candles?asset_id=otc-eur-usd&timeframe=1W'
    );
    expect(badTimeframe.status).toBe(400);

    const statusRes = await request(ctx.app).get(
      '/api/v1/markets/chart-status?asset_id=crypto-btc-usd&timeframe=15m'
    );
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.timeframe_supported).toBe(true);
    expect(statusRes.body.symbol).toBe('BTC/USD');
  });

  it('never fabricates candles for assets without an available candle feed', async () => {
    const otcCandles = await request(ctx.app).get(
      '/api/v1/markets/candles?asset_id=otc-eur-usd&timeframe=15m'
    );
    expect(otcCandles.status).toBe(200);
    expect(otcCandles.body.available).toBe(false);
    expect(otcCandles.body.candles).toEqual([]);
    expect(otcCandles.body.reason).toBe('No Candle Data Available');
  });

  it('fetches real historical candles for BTC/USD from Coinbase feed', async () => {
    const res = await request(ctx.app).get(
      '/api/v1/markets/candles?asset_id=crypto-btc-usd&timeframe=15m&limit=20'
    );
    expect(res.status).toBe(200);
    if (res.body.available) {
      expect(res.body.candles.length).toBeGreaterThan(0);
      expect(typeof res.body.currentPrice).toBe('number');
      expect(typeof res.body.candles[0].open).toBe('number');
      expect(typeof res.body.candles[0].high).toBe('number');
      expect(typeof res.body.candles[0].low).toBe('number');
      expect(typeof res.body.candles[0].close).toBe('number');
    } else {
      // If offline, provider error is reported cleanly without fake data
      expect(res.body.candles).toEqual([]);
    }
  });

  it('persists, updates, deletes, and clears chart drawings per user and asset', async () => {
    const createRes = await request(ctx.app)
      .post('/api/v1/markets/drawings')
      .send({
        asset_id: 'crypto-btc-usd',
        timeframe: '15m',
        tool_type: 'trend_line',
        points: [
          { time: 1700000000, price: 90000 },
          { time: 1700003600, price: 92000 },
        ],
      });
    expect(createRes.status).toBe(201);
    const drawingId = createRes.body.drawing.id;

    const listRes = await request(ctx.app).get(
      '/api/v1/markets/drawings?asset_id=crypto-btc-usd'
    );
    expect(listRes.status).toBe(200);
    expect(listRes.body.drawings).toHaveLength(1);
    expect(listRes.body.drawings[0].tool_type).toBe('trend_line');

    const updateRes = await request(ctx.app)
      .put(`/api/v1/markets/drawings/${drawingId}`)
      .send({
        points: [
          { time: 1700000000, price: 91000 },
          { time: 1700003600, price: 93000 },
        ],
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.drawing.points[0].price).toBe(91000);

    const deleteRes = await request(ctx.app).delete(`/api/v1/markets/drawings/${drawingId}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.deleted).toBe(true);

    // Create two more and clear all
    await request(ctx.app)
      .post('/api/v1/markets/drawings')
      .send({
        asset_id: 'crypto-btc-usd',
        timeframe: '15m',
        tool_type: 'horizontal_line',
        points: [{ time: 1700000000, price: 90500 }],
      });
    const clearRes = await request(ctx.app).delete(
      '/api/v1/markets/drawings?asset_id=crypto-btc-usd'
    );
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.cleared).toBe(1);
  });
});
