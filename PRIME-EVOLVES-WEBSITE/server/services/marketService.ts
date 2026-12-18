import type { DatabaseSync } from 'node:sqlite';
import type {
  AssetRecord,
  EnrichedAsset,
  MarketCategory,
  MarketEngineInfo,
  MarketProviderRecord,
} from '../types/market.js';
import { ProviderManager, type ProviderFetchResult } from './providerManager.js';

export const ENGINE_METADATA: Record<
  MarketCategory,
  { label: string; shortLabel: string; description: string; order: number }
> = {
  LIVE_FOREX: {
    label: 'Live Forex',
    shortLabel: 'Forex',
    description: 'Major, minor & cross currency pairs via institutional FX feed',
    order: 1,
  },
  OTC: {
    label: 'OTC Market',
    shortLabel: 'OTC',
    description: 'Isolated OTC instruments via authorized OTC engine',
    order: 2,
  },
  CRYPTO: {
    label: 'Cryptocurrencies',
    shortLabel: 'Crypto',
    description: 'Digital assets & USD pairs via crypto aggregator',
    order: 3,
  },
  COMMODITIES: {
    label: 'Commodities',
    shortLabel: 'Commodities',
    description: 'Precious metals & energy futures',
    order: 4,
  },
  STOCKS: {
    label: 'Stocks',
    shortLabel: 'Stocks',
    description: 'Global blue-chip & technology equities',
    order: 5,
  },
  INDICES: {
    label: 'Indices',
    shortLabel: 'Indices',
    description: 'Benchmark global equity indices',
    order: 6,
  },
};

export interface AssetQueryOptions {
  category?: MarketCategory | 'ALL';
  availability?: 'ALL' | 'AVAILABLE' | 'UNAVAILABLE';
  sort?: 'order' | 'alpha' | 'recent' | 'category';
  q?: string;
  userId?: string;
  now?: Date;
}

export class MarketService {
  private db: DatabaseSync;
  public providerManager: ProviderManager;

  constructor(db: DatabaseSync, providerManager: ProviderManager) {
    this.db = db;
    this.providerManager = providerManager;
  }

  private getProviderMap(): Map<string, MarketProviderRecord> {
    const providers = this.providerManager.getAllProviders();
    return new Map(providers.map((p) => [p.id, p]));
  }

  private getRecentMap(userId: string): Map<string, string> {
    const rows = this.db
      .prepare(
        'SELECT asset_id, selected_at FROM recently_selected_assets WHERE user_id = ? ORDER BY selected_at DESC'
      )
      .all(userId) as Array<{ asset_id: string; selected_at: string }>;
    return new Map(rows.map((r) => [r.asset_id, r.selected_at]));
  }

  getMarketEngines(now: Date = new Date()): MarketEngineInfo[] {
    const providerMap = this.getProviderMap();
    const assets = this.db
      .prepare('SELECT * FROM assets WHERE is_active = 1 ORDER BY display_order ASC')
      .all() as unknown as AssetRecord[];

    const categories = Object.keys(ENGINE_METADATA) as MarketCategory[];

    return categories
      .sort((a, b) => ENGINE_METADATA[a].order - ENGINE_METADATA[b].order)
      .map((category) => {
        const meta = ENGINE_METADATA[category];
        const categoryAssets = assets.filter((a) => a.category === category);
        const provider = Array.from(providerMap.values()).find((p) => p.category === category);
        const enriched = categoryAssets.map((a) =>
          this.providerManager.enrichAsset(a, providerMap, null, now)
        );
        const availableCount = enriched.filter((a) => a.status === 'AVAILABLE').length;

        return {
          id: category,
          label: meta.label,
          shortLabel: meta.shortLabel,
          description: meta.description,
          provider_id: provider?.id ?? '',
          provider_name: provider?.name ?? 'Unassigned',
          provider_status: provider?.status ?? 'UNAVAILABLE',
          is_authorized: Boolean(provider?.is_authorized),
          total_assets: categoryAssets.length,
          available_assets: availableCount,
          is_otc: category === 'OTC',
        };
      });
  }

  getAssets(options: AssetQueryOptions = {}): EnrichedAsset[] {
    const userId = options.userId || 'default-terminal-user';
    const now = options.now || new Date();
    const providerMap = this.getProviderMap();
    const recentMap = this.getRecentMap(userId);

    const rows = this.db
      .prepare('SELECT * FROM assets WHERE is_active = 1 ORDER BY category ASC, display_order ASC')
      .all() as unknown as AssetRecord[];

    let enriched = rows.map((row) =>
      this.providerManager.enrichAsset(row, providerMap, recentMap.get(row.id) ?? null, now)
    );

    if (options.category && options.category !== 'ALL') {
      enriched = enriched.filter((a) => a.category === options.category);
    }

    if (options.q && options.q.trim().length > 0) {
      const needle = options.q.trim().toLowerCase();
      enriched = enriched.filter(
        (a) =>
          a.symbol.toLowerCase().includes(needle) ||
          a.name.toLowerCase().includes(needle) ||
          a.market_type.toLowerCase().includes(needle) ||
          a.category.toLowerCase().includes(needle) ||
          ENGINE_METADATA[a.category].label.toLowerCase().includes(needle)
      );
    }

    if (options.availability === 'AVAILABLE') {
      enriched = enriched.filter((a) => a.status === 'AVAILABLE');
    } else if (options.availability === 'UNAVAILABLE') {
      enriched = enriched.filter((a) => a.status !== 'AVAILABLE');
    }

    const sortMode = options.sort || 'order';
    if (sortMode === 'alpha') {
      enriched.sort((a, b) => a.symbol.localeCompare(b.symbol));
    } else if (sortMode === 'recent') {
      enriched.sort((a, b) => {
        const aTime = a.last_selected_at ? Date.parse(a.last_selected_at) : 0;
        const bTime = b.last_selected_at ? Date.parse(b.last_selected_at) : 0;
        if (bTime !== aTime) return bTime - aTime;
        return a.display_order - b.display_order;
      });
    } else if (sortMode === 'category') {
      enriched.sort((a, b) => {
        const orderDiff = ENGINE_METADATA[a.category].order - ENGINE_METADATA[b.category].order;
        if (orderDiff !== 0) return orderDiff;
        return a.symbol.localeCompare(b.symbol);
      });
    } else {
      enriched.sort((a, b) => {
        const orderDiff = ENGINE_METADATA[a.category].order - ENGINE_METADATA[b.category].order;
        if (orderDiff !== 0) return orderDiff;
        return a.display_order - b.display_order;
      });
    }

    return enriched;
  }

  getAssetById(assetId: string, userId = 'default-terminal-user', now = new Date()): EnrichedAsset | null {
    const row = this.db
      .prepare('SELECT * FROM assets WHERE id = ?')
      .get(assetId) as AssetRecord | undefined;
    if (!row) return null;

    const providerMap = this.getProviderMap();
    const recentMap = this.getRecentMap(userId);
    return this.providerManager.enrichAsset(row, providerMap, recentMap.get(row.id) ?? null, now);
  }

  getRecentlySelectedAssets(userId = 'default-terminal-user', limit = 10, now = new Date()): EnrichedAsset[] {
    const providerMap = this.getProviderMap();
    const rows = this.db
      .prepare(
        `SELECT a.*, r.selected_at as recent_selected_at
         FROM recently_selected_assets r
         INNER JOIN assets a ON a.id = r.asset_id
         WHERE r.user_id = ? AND a.is_active = 1
         ORDER BY r.selected_at DESC
         LIMIT ?`
      )
      .all(userId, limit) as unknown as Array<AssetRecord & { recent_selected_at: string }>;

    return rows.map((row) =>
      this.providerManager.enrichAsset(row, providerMap, row.recent_selected_at, now)
    );
  }

  recordRecentSelection(userId: string, assetId: string): string {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO recently_selected_assets (user_id, asset_id, selected_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, asset_id) DO UPDATE SET selected_at = excluded.selected_at`
      )
      .run(userId, assetId, now);
    return now;
  }

  async selectAsset(
    assetId: string,
    userId = 'default-terminal-user',
    now = new Date()
  ): Promise<{ asset: EnrichedAsset; providerData: ProviderFetchResult } | null> {
    const row = this.db
      .prepare('SELECT * FROM assets WHERE id = ? AND is_active = 1')
      .get(assetId) as AssetRecord | undefined;
    if (!row) return null;

    const providerData = await this.providerManager.requestAssetMarketData(row, now);
    const selectedAt = this.recordRecentSelection(userId, row.id);
    const providerMap = this.getProviderMap();
    const enriched = this.providerManager.enrichAsset(row, providerMap, selectedAt, now);

    return {
      asset: enriched,
      providerData,
    };
  }
}
