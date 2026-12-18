import { Router, type Request, type Response } from 'express';
import { ENGINE_METADATA, MarketService } from '../services/marketService.js';
import { CandleService } from '../services/candleService.js';
import { DrawingService, type DrawingToolType } from '../services/drawingService.js';
import type { AssetRecord, MarketCategory } from '../types/market.js';

const VALID_DRAWING_TOOLS = new Set<string>([
  'trend_line',
  'horizontal_line',
  'vertical_line',
  'ray',
  'rectangle',
  'fibonacci',
  'text',
  'brush',
]);

const VALID_CATEGORIES = new Set<string>(Object.keys(ENGINE_METADATA));

function getUserId(req: Request): string {
  const headerUser = req.header('x-user-id');
  if (headerUser && headerUser.trim().length > 0) {
    return headerUser.trim();
  }
  return 'default-terminal-user';
}

export function createMarketRouter(
  marketService: MarketService,
  candleService?: CandleService,
  drawingService?: DrawingService
): Router {
  const router = Router();

  // GET /api/v1/markets/engines
  router.get('/engines', (_req: Request, res: Response) => {
    const engines = marketService.getMarketEngines();
    res.json({ engines });
  });

  // GET /api/v1/markets/providers/status
  router.get('/providers/status', (_req: Request, res: Response) => {
    const providers = marketService.providerManager.getAllProviders().map((p) => ({
      ...p,
      is_authorized: Boolean(p.is_authorized),
    }));
    res.json({ providers });
  });

  // GET /api/v1/markets/recently-selected
  router.get('/recently-selected', (req: Request, res: Response) => {
    const userId = getUserId(req);
    const limitParam = Number(req.query.limit ?? 10);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 25) : 10;
    const assets = marketService.getRecentlySelectedAssets(userId, limit);
    res.json({ assets });
  });

  // GET /api/v1/markets/assets/search?q={query}
  router.get('/assets/search', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const categoryParam =
      typeof req.query.category === 'string' ? req.query.category.toUpperCase() : 'ALL';

    if (categoryParam !== 'ALL' && !VALID_CATEGORIES.has(categoryParam)) {
      res.status(400).json({ error: `Invalid category "${categoryParam}"` });
      return;
    }

    const assets = marketService.getAssets({
      q,
      category: categoryParam as MarketCategory | 'ALL',
      userId: getUserId(req),
    });
    res.json({ query: q, count: assets.length, assets });
  });

  // GET /api/v1/markets/assets/category/:category
  router.get('/assets/category/:category', (req: Request, res: Response) => {
    const category = String(req.params.category || '').toUpperCase();
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ error: `Unknown market category "${req.params.category}"` });
      return;
    }

    const assets = marketService.getAssets({
      category: category as MarketCategory,
      userId: getUserId(req),
    });
    res.json({ category, count: assets.length, assets });
  });

  // GET /api/v1/markets/assets
  router.get('/assets', (req: Request, res: Response) => {
    const categoryParam =
      typeof req.query.category === 'string' ? req.query.category.toUpperCase() : 'ALL';
    if (categoryParam !== 'ALL' && !VALID_CATEGORIES.has(categoryParam)) {
      res.status(400).json({ error: `Invalid category "${categoryParam}"` });
      return;
    }

    const availabilityParam =
      typeof req.query.availability === 'string'
        ? req.query.availability.toUpperCase()
        : 'ALL';
    if (!['ALL', 'AVAILABLE', 'UNAVAILABLE'].includes(availabilityParam)) {
      res.status(400).json({ error: `Invalid availability filter "${availabilityParam}"` });
      return;
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort.toLowerCase() : 'order';
    if (!['order', 'alpha', 'recent', 'category'].includes(sortParam)) {
      res.status(400).json({ error: `Invalid sort option "${sortParam}"` });
      return;
    }

    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const assets = marketService.getAssets({
      category: categoryParam as MarketCategory | 'ALL',
      availability: availabilityParam as 'ALL' | 'AVAILABLE' | 'UNAVAILABLE',
      sort: sortParam as 'order' | 'alpha' | 'recent' | 'category',
      q,
      userId: getUserId(req),
    });

    res.json({ count: assets.length, assets });
  });

  // POST /api/v1/markets/assets/select
  router.post('/assets/select', async (req: Request, res: Response) => {
    const assetId = req.body?.asset_id;
    if (typeof assetId !== 'string' || assetId.trim().length === 0) {
      res.status(400).json({ error: 'Request body must include a non-empty string "asset_id".' });
      return;
    }

    const result = await marketService.selectAsset(assetId.trim(), getUserId(req));
    if (!result) {
      res.status(404).json({ error: `Asset "${assetId}" not found or inactive.` });
      return;
    }

    res.json(result);
  });

  // GET /api/v1/markets/candles?asset_id=...&timeframe=...&limit=...&before=...
  router.get('/candles', async (req: Request, res: Response) => {
    if (!candleService) {
      res.status(503).json({ error: 'Candle service not initialized' });
      return;
    }

    const assetId = typeof req.query.asset_id === 'string' ? req.query.asset_id.trim() : '';
    const timeframe = typeof req.query.timeframe === 'string' ? req.query.timeframe.trim() : '15m';
    const limitParam = req.query.limit ? Number(req.query.limit) : 200;
    const beforeParam = req.query.before ? Number(req.query.before) : undefined;

    if (!assetId) {
      res.status(400).json({ error: 'Query parameter "asset_id" is required.' });
      return;
    }
    if (req.query.limit && (!Number.isFinite(limitParam) || limitParam <= 0)) {
      res.status(400).json({ error: 'Query parameter "limit" must be a positive number.' });
      return;
    }
    if (req.query.before && (!Number.isFinite(beforeParam) || beforeParam! <= 0)) {
      res.status(400).json({ error: 'Query parameter "before" must be a valid UNIX timestamp in seconds.' });
      return;
    }

    const assetRow = marketService['db']
      .prepare('SELECT * FROM assets WHERE id = ? AND is_active = 1')
      .get(assetId) as AssetRecord | undefined;

    if (!assetRow) {
      res.status(404).json({ error: `Asset "${assetId}" not found.` });
      return;
    }

    if (!candleService.isValidTimeframe(assetRow.category, timeframe)) {
      res.status(400).json({
        error: `Unsupported timeframe "${timeframe}" for ${assetRow.category}.`,
      });
      return;
    }

    const data = await candleService.getCandles(assetRow, timeframe, {
      limit: limitParam,
      before: beforeParam,
    });
    res.json(data);
  });

  // GET /api/v1/markets/history?asset_id=...&timeframe=...&before=...&limit=...
  router.get('/history', async (req: Request, res: Response) => {
    if (!candleService) {
      res.status(503).json({ error: 'Candle service not initialized' });
      return;
    }

    const assetId = typeof req.query.asset_id === 'string' ? req.query.asset_id.trim() : '';
    const timeframe = typeof req.query.timeframe === 'string' ? req.query.timeframe.trim() : '15m';
    const beforeParam = req.query.before ? Number(req.query.before) : undefined;
    const limitParam = req.query.limit ? Number(req.query.limit) : 150;

    if (!assetId || !beforeParam || !Number.isFinite(beforeParam)) {
      res.status(400).json({ error: 'Query parameters "asset_id" and numeric "before" are required.' });
      return;
    }

    const assetRow = marketService['db']
      .prepare('SELECT * FROM assets WHERE id = ? AND is_active = 1')
      .get(assetId) as AssetRecord | undefined;
    if (!assetRow) {
      res.status(404).json({ error: `Asset "${assetId}" not found.` });
      return;
    }

    const data = await candleService.getCandles(assetRow, timeframe, {
      limit: limitParam,
      before: beforeParam,
    });
    res.json(data);
  });

  // GET /api/v1/markets/chart-status?asset_id=...&timeframe=...
  router.get('/chart-status', (req: Request, res: Response) => {
    const assetId = typeof req.query.asset_id === 'string' ? req.query.asset_id.trim() : '';
    const timeframe = typeof req.query.timeframe === 'string' ? req.query.timeframe.trim() : '15m';
    if (!assetId) {
      res.status(400).json({ error: 'Query parameter "asset_id" is required.' });
      return;
    }

    const asset = marketService.getAssetById(assetId, getUserId(req));
    if (!asset) {
      res.status(404).json({ error: `Asset "${assetId}" not found.` });
      return;
    }

    const supported = candleService
      ? candleService.isValidTimeframe(asset.category, timeframe)
      : true;

    res.json({
      asset_id: asset.id,
      symbol: asset.symbol,
      timeframe,
      timeframe_supported: supported,
      status: asset.status,
      reason: asset.status_reason,
      provider_name: asset.provider_name,
      provider_status: asset.provider_status,
      checked_at: new Date().toISOString(),
    });
  });

  // GET /api/v1/markets/drawings?asset_id=...
  router.get('/drawings', (req: Request, res: Response) => {
    if (!drawingService) {
      res.status(503).json({ error: 'Drawing service not initialized' });
      return;
    }
    const assetId = typeof req.query.asset_id === 'string' ? req.query.asset_id.trim() : '';
    if (!assetId) {
      res.status(400).json({ error: 'Query parameter "asset_id" is required.' });
      return;
    }
    const drawings = drawingService.getDrawings(getUserId(req), assetId);
    res.json({ drawings });
  });

  // POST /api/v1/markets/drawings
  router.post('/drawings', (req: Request, res: Response) => {
    if (!drawingService) {
      res.status(503).json({ error: 'Drawing service not initialized' });
      return;
    }
    const { id, asset_id, timeframe, tool_type, points, style, text } = req.body ?? {};
    if (
      typeof asset_id !== 'string' ||
      typeof timeframe !== 'string' ||
      typeof tool_type !== 'string' ||
      !VALID_DRAWING_TOOLS.has(tool_type) ||
      !Array.isArray(points) ||
      points.length === 0
    ) {
      res.status(400).json({ error: 'Invalid drawing payload.' });
      return;
    }

    const asset = marketService.getAssetById(asset_id, getUserId(req));
    if (!asset) {
      res.status(404).json({ error: `Asset "${asset_id}" not found.` });
      return;
    }

    const drawing = drawingService.createDrawing({
      id: typeof id === 'string' ? id : undefined,
      userId: getUserId(req),
      assetId: asset_id,
      timeframe,
      toolType: tool_type as DrawingToolType,
      points,
      style,
      text: typeof text === 'string' ? text : null,
    });
    res.status(201).json({ drawing });
  });

  // PUT /api/v1/markets/drawings/:drawing_id
  router.put('/drawings/:drawing_id', (req: Request, res: Response) => {
    if (!drawingService) {
      res.status(503).json({ error: 'Drawing service not initialized' });
      return;
    }
    const drawingId = String(req.params.drawing_id);
    const { points, style, text } = req.body ?? {};
    const updated = drawingService.updateDrawing(drawingId, getUserId(req), {
      points,
      style,
      text,
    });
    if (!updated) {
      res.status(404).json({ error: `Drawing "${drawingId}" not found.` });
      return;
    }
    res.json({ drawing: updated });
  });

  // DELETE /api/v1/markets/drawings/:drawing_id
  router.delete('/drawings/:drawing_id', (req: Request, res: Response) => {
    if (!drawingService) {
      res.status(503).json({ error: 'Drawing service not initialized' });
      return;
    }
    const drawingId = String(req.params.drawing_id);
    const deleted = drawingService.deleteDrawing(drawingId, getUserId(req));
    if (!deleted) {
      res.status(404).json({ error: `Drawing "${drawingId}" not found.` });
      return;
    }
    res.json({ deleted: true, id: drawingId });
  });

  // DELETE /api/v1/markets/drawings?asset_id=...
  router.delete('/drawings', (req: Request, res: Response) => {
    if (!drawingService) {
      res.status(503).json({ error: 'Drawing service not initialized' });
      return;
    }
    const assetId = typeof req.query.asset_id === 'string' ? req.query.asset_id.trim() : '';
    if (!assetId) {
      res.status(400).json({ error: 'Query parameter "asset_id" is required.' });
      return;
    }
    const count = drawingService.clearDrawings(getUserId(req), assetId);
    res.json({ cleared: count });
  });

  // GET /api/v1/markets/assets/:asset_id/status
  router.get('/assets/:asset_id/status', (req: Request, res: Response) => {
    const assetId = String(req.params.asset_id);
    const asset = marketService.getAssetById(assetId, getUserId(req));
    if (!asset) {
      res.status(404).json({ error: `Asset "${assetId}" not found.` });
      return;
    }

    res.json({
      asset_id: asset.id,
      symbol: asset.symbol,
      category: asset.category,
      is_otc: asset.is_otc,
      status: asset.status,
      status_reason: asset.status_reason,
      provider_id: asset.provider_id,
      provider_name: asset.provider_name,
      provider_status: asset.provider_status,
      trading_session: asset.trading_session,
      checked_at: new Date().toISOString(),
    });
  });

  // GET /api/v1/markets/assets/:asset_id
  router.get('/assets/:asset_id', (req: Request, res: Response) => {
    const assetId = String(req.params.asset_id);
    const asset = marketService.getAssetById(assetId, getUserId(req));
    if (!asset) {
      res.status(404).json({ error: `Asset "${assetId}" not found.` });
      return;
    }

    res.json({ asset });
  });

  return router;
}
