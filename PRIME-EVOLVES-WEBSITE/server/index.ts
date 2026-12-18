import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { createMarketApp } from './app.js';
import type { AssetRecord, MarketProviderRecord } from './types/market.js';

const PORT = Number(process.env.MARKET_API_PORT || 4000);

interface ClientSubscription {
  assetId: string;
  timeframe: string;
}

const wssClients = new Map<WebSocket, ClientSubscription | null>();

function broadcast(payload: unknown) {
  const message = JSON.stringify(payload);
  for (const [client] of wssClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

const { app, db, marketService, providerManager, candleService } = createMarketApp({
  onProviderStatusChange: (providers: MarketProviderRecord[]) => {
    broadcast({
      type: 'PROVIDER_STATUS_UPDATE',
      providers: providers.map((p) => ({ ...p, is_authorized: Boolean(p.is_authorized) })),
      engines: marketService.getMarketEngines(),
      timestamp: new Date().toISOString(),
    });
  },
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/markets' });

wss.on('connection', (ws) => {
  wssClients.set(ws, null);

  // Send initial snapshot of providers & engines
  ws.send(
    JSON.stringify({
      type: 'MARKET_SNAPSHOT',
      providers: providerManager.getAllProviders().map((p) => ({
        ...p,
        is_authorized: Boolean(p.is_authorized),
      })),
      engines: marketService.getMarketEngines(),
      timestamp: new Date().toISOString(),
    })
  );

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        assetId?: string;
        timeframe?: string;
      };
      if (msg.type === 'SUBSCRIBE_CHART' && typeof msg.assetId === 'string') {
        wssClients.set(ws, {
          assetId: msg.assetId,
          timeframe: typeof msg.timeframe === 'string' ? msg.timeframe : '15m',
        });
      } else if (msg.type === 'UNSUBSCRIBE_CHART') {
        wssClients.set(ws, null);
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on('close', () => {
    wssClients.delete(ws);
  });
});

// Stream real latest candle updates for subscribed charts every 5s (no simulated prices)
const candleStreamTimer = setInterval(async () => {
  if (wssClients.size === 0) return;

  // Deduplicate active (assetId, timeframe) subscriptions
  const uniqueSubs = new Map<string, ClientSubscription>();
  for (const [, sub] of wssClients) {
    if (sub) {
      uniqueSubs.set(`${sub.assetId}:${sub.timeframe}`, sub);
    }
  }

  for (const [key, sub] of uniqueSubs) {
    const assetRow = db
      .prepare('SELECT * FROM assets WHERE id = ? AND is_active = 1')
      .get(sub.assetId) as AssetRecord | undefined;
    if (!assetRow) continue;

    const result = await candleService.getCandles(assetRow, sub.timeframe, { limit: 10 });
    if (!result.available || result.candles.length === 0) continue;

    const latestCandle = result.candles[result.candles.length - 1];
    const payload = JSON.stringify({
      type: 'CANDLE_UPDATE',
      assetId: sub.assetId,
      timeframe: sub.timeframe,
      candle: latestCandle,
      currentPrice: result.currentPrice,
      priceChange: result.priceChange,
      priceChangePercent: result.priceChangePercent,
      timestamp: new Date().toISOString(),
    });

    for (const [client, clientSub] of wssClients) {
      if (
        client.readyState === WebSocket.OPEN &&
        clientSub &&
        `${clientSub.assetId}:${clientSub.timeframe}` === key
      ) {
        client.send(payload);
      }
    }
  }
}, 5_000);

candleStreamTimer.unref();

// Periodic session & provider heartbeat every 30s
const heartbeatTimer = setInterval(() => {
  if (wssClients.size === 0) return;
  broadcast({
    type: 'MARKET_HEARTBEAT',
    providers: providerManager.getAllProviders().map((p) => ({
      ...p,
      is_authorized: Boolean(p.is_authorized),
    })),
    engines: marketService.getMarketEngines(),
    timestamp: new Date().toISOString(),
  });
}, 30_000);

heartbeatTimer.unref();

server.listen(PORT, () => {
  console.log(`[PRIME EVOLVES] Market Engines & Charts API listening on http://localhost:${PORT}`);
});
