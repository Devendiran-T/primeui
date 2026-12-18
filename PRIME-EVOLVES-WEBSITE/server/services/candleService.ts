import type { AssetRecord, MarketCategory } from '../types/market.js';
import { getSupportedTimeframesForCategory, ProviderManager } from './providerManager.js';

export interface CandlePoint {
  time: number; // UNIX seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandleResponse {
  available: boolean;
  asset_id: string;
  symbol: string;
  timeframe: string;
  supportedTimeframes: string[];
  candles: CandlePoint[];
  currentPrice: number | null;
  priceChange: number | null;
  priceChangePercent: number | null;
  status: string;
  reason: string;
  hasMoreHistory: boolean;
}

const TIMEFRAME_SECONDS: Record<string, number> = {
  '1s': 1,
  '5s': 5,
  '15s': 15,
  '30s': 30,
  '1m': 60,
  '2m': 120,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1H': 3600,
  '4H': 14400,
  '1D': 86400,
  '1W': 604800,
};

const COINBASE_PRODUCTS: Record<string, string> = {
  'BTC/USD': 'BTC-USD',
  'ETH/USD': 'ETH-USD',
  'LTC/USD': 'LTC-USD',
  'XRP/USD': 'XRP-USD',
  'BCH/USD': 'BCH-USD',
  'ADA/USD': 'ADA-USD',
  'SOL/USD': 'SOL-USD',
  'DOGE/USD': 'DOGE-USD',
};

interface CacheEntry {
  expiresAt: number;
  candles: CandlePoint[];
}

export class CandleService {
  private providerManager: ProviderManager;
  private cache = new Map<string, CacheEntry>();

  constructor(providerManager: ProviderManager) {
    this.providerManager = providerManager;
  }

  isValidTimeframe(category: MarketCategory, timeframe: string): boolean {
    return getSupportedTimeframesForCategory(category).includes(timeframe);
  }

  async getCandles(
    asset: AssetRecord,
    timeframe: string,
    options?: { limit?: number; before?: number; now?: Date }
  ): Promise<CandleResponse> {
    const supportedTimeframes = getSupportedTimeframesForCategory(asset.category);
    const provider = this.providerManager.getProviderById(asset.provider_id);
    const { status, reason } = this.providerManager.computeAssetStatus(
      asset,
      provider,
      options?.now
    );

    if (!supportedTimeframes.includes(timeframe)) {
      return {
        available: false,
        asset_id: asset.id,
        symbol: asset.symbol,
        timeframe,
        supportedTimeframes,
        candles: [],
        currentPrice: null,
        priceChange: null,
        priceChangePercent: null,
        status: 'UNAVAILABLE',
        reason: `Timeframe "${timeframe}" is not supported for ${asset.category}.`,
        hasMoreHistory: false,
      };
    }

    if (status !== 'AVAILABLE') {
      return {
        available: false,
        asset_id: asset.id,
        symbol: asset.symbol,
        timeframe,
        supportedTimeframes,
        candles: [],
        currentPrice: null,
        priceChange: null,
        priceChangePercent: null,
        status,
        reason,
        hasMoreHistory: false,
      };
    }

    // Real market candle feed for CRYPTO via Coinbase Exchange public API
    if (asset.category === 'CRYPTO' && COINBASE_PRODUCTS[asset.symbol]) {
      const product = COINBASE_PRODUCTS[asset.symbol];
      const limit = Math.min(Math.max(options?.limit ?? 200, 10), 300);
      try {
        const candles = await this.fetchCoinbaseCandles(
          product,
          timeframe,
          limit,
          options?.before,
          provider?.timeout_ms ?? 4000
        );

        if (candles.length === 0) {
          return {
            available: false,
            asset_id: asset.id,
            symbol: asset.symbol,
            timeframe,
            supportedTimeframes,
            candles: [],
            currentPrice: null,
            priceChange: null,
            priceChangePercent: null,
            status: 'AVAILABLE',
            reason: 'No Candle Data Available',
            hasMoreHistory: false,
          };
        }

        const first = candles[0];
        const latest = candles[candles.length - 1];
        const priceChange = Number((latest.close - first.open).toFixed(6));
        const priceChangePercent =
          first.open !== 0 ? Number(((priceChange / first.open) * 100).toFixed(2)) : 0;

        return {
          available: true,
          asset_id: asset.id,
          symbol: asset.symbol,
          timeframe,
          supportedTimeframes,
          candles,
          currentPrice: latest.close,
          priceChange,
          priceChangePercent,
          status: 'AVAILABLE',
          reason: `Live candles from ${provider?.name ?? 'Crypto Feed'}`,
          hasMoreHistory: candles.length >= 20,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upstream candle request failed';
        return {
          available: false,
          asset_id: asset.id,
          symbol: asset.symbol,
          timeframe,
          supportedTimeframes,
          candles: [],
          currentPrice: null,
          priceChange: null,
          priceChangePercent: null,
          status: 'PROVIDER ERROR',
          reason: msg,
          hasMoreHistory: false,
        };
      }
    }

    // Categories without an authorized historical candle feed return explicit No Candle Data Available
    // Never fabricate simulated candles or substitute data from another asset.
    return {
      available: false,
      asset_id: asset.id,
      symbol: asset.symbol,
      timeframe,
      supportedTimeframes,
      candles: [],
      currentPrice: null,
      priceChange: null,
      priceChangePercent: null,
      status,
      reason: 'No Candle Data Available',
      hasMoreHistory: false,
    };
  }

  private async fetchCoinbaseCandles(
    product: string,
    timeframe: string,
    limit: number,
    beforeSec?: number,
    timeoutMs = 4000
  ): Promise<CandlePoint[]> {
    const cacheKey = `${product}:${timeframe}:${beforeSec ?? 'latest'}:${limit}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.candles;
    }

    // Map timeframe to native Coinbase granularity (60, 300, 900, 3600, 21600, 86400)
    const targetSec = TIMEFRAME_SECONDS[timeframe];
    let baseGranularity = 900;
    if (timeframe === '1m' || timeframe === '2m') baseGranularity = 60;
    else if (timeframe === '5m') baseGranularity = 300;
    else if (timeframe === '15m' || timeframe === '30m') baseGranularity = 900;
    else if (timeframe === '1H' || timeframe === '4H') baseGranularity = 3600;
    else if (timeframe === '1D' || timeframe === '1W') baseGranularity = 86400;

    const factor = Math.max(1, Math.round(targetSec / baseGranularity));
    const endSec = beforeSec ? beforeSec - 1 : Math.floor(Date.now() / 1000);
    const neededBaseBars = Math.min(300, limit * factor);
    const startSec = endSec - neededBaseBars * baseGranularity;

    const url = new URL(`https://api.exchange.coinbase.com/products/${product}/candles`);
    url.searchParams.set('granularity', String(baseGranularity));
    url.searchParams.set('start', new Date(startSec * 1000).toISOString());
    url.searchParams.set('end', new Date(endSec * 1000).toISOString());

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'PRIME-EVOLVES-Terminal/1.0' },
      });

      if (!response.ok) {
        throw new Error(`Provider returned HTTP ${response.status}`);
      }

      // Coinbase returns [time, low, high, open, close, volume] descending
      const raw = (await response.json()) as Array<[number, number, number, number, number, number]>;
      const sorted: CandlePoint[] = raw
        .map(([time, low, high, open, close, volume]) => ({
          time,
          open,
          high,
          low,
          close,
          volume,
        }))
        .sort((a, b) => a.time - b.time);

      const finalCandles =
        factor > 1 ? this.aggregateCandles(sorted, targetSec) : sorted;

      this.cache.set(cacheKey, {
        expiresAt: Date.now() + (beforeSec ? 60_000 : 5_000),
        candles: finalCandles,
      });

      return finalCandles;
    } finally {
      clearTimeout(timer);
    }
  }

  private aggregateCandles(candles: CandlePoint[], bucketSec: number): CandlePoint[] {
    const buckets = new Map<number, CandlePoint>();
    for (const c of candles) {
      const bucketTime = Math.floor(c.time / bucketSec) * bucketSec;
      const existing = buckets.get(bucketTime);
      if (!existing) {
        buckets.set(bucketTime, {
          time: bucketTime,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume ?? 0,
        });
      } else {
        existing.high = Math.max(existing.high, c.high);
        existing.low = Math.min(existing.low, c.low);
        existing.close = c.close;
        existing.volume = (existing.volume ?? 0) + (c.volume ?? 0);
      }
    }
    return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
  }
}
