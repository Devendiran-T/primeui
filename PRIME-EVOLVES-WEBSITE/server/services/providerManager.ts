import type { DatabaseSync } from 'node:sqlite';
import type {
  AssetAvailabilityStatus,
  AssetRecord,
  EnrichedAsset,
  MarketCategory,
  MarketProviderRecord,
  ProviderConnectionStatus,
  TradingSessionSchedule,
} from '../types/market.js';
import { evaluateMarketSession } from './sessionEvaluator.js';

export interface ProviderFetchResult {
  ok: boolean;
  providerId: string;
  providerName: string;
  providerSymbol: string;
  status: AssetAvailabilityStatus;
  reason: string;
  chartReady: boolean;
  supportedTimeframes: string[];
  attempts: number;
  latencyMs: number | null;
  fetchedAt: string;
  isOtc: boolean;
}

export class ProviderManager {
  private db: DatabaseSync;
  private onStatusChange?: (providers: MarketProviderRecord[]) => void;

  constructor(
    db: DatabaseSync,
    onStatusChange?: (providers: MarketProviderRecord[]) => void
  ) {
    this.db = db;
    this.onStatusChange = onStatusChange;
  }

  getAllProviders(): MarketProviderRecord[] {
    return this.db
      .prepare('SELECT * FROM market_providers ORDER BY category ASC')
      .all() as unknown as MarketProviderRecord[];
  }

  getProviderById(providerId: string): MarketProviderRecord | undefined {
    return this.db
      .prepare('SELECT * FROM market_providers WHERE id = ?')
      .get(providerId) as MarketProviderRecord | undefined;
  }

  updateProviderStatus(
    providerId: string,
    status: ProviderConnectionStatus,
    options?: { latencyMs?: number | null; lastError?: string | null; isAuthorized?: number }
  ): MarketProviderRecord | undefined {
    const existing = this.getProviderById(providerId);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const latency = options?.latencyMs !== undefined ? options.latencyMs : existing.latency_ms;
    const lastError =
      options?.lastError !== undefined
        ? options.lastError
        : status === 'CONNECTED'
          ? null
          : existing.last_error;
    const isAuthorized =
      options?.isAuthorized !== undefined ? options.isAuthorized : existing.is_authorized;

    this.db
      .prepare(
        `UPDATE market_providers
         SET status = ?, latency_ms = ?, last_error = ?, is_authorized = ?, last_checked_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(status, latency, lastError, isAuthorized, now, now, providerId);

    const updated = this.getProviderById(providerId);
    if (this.onStatusChange) {
      this.onStatusChange(this.getAllProviders());
    }
    return updated;
  }

  /**
   * Computes the authoritative asset availability status from:
   * 1. Asset active/available configuration
   * 2. Provider authorization & connection health
   * 3. Real UTC market session schedule
   */
  computeAssetStatus(
    asset: AssetRecord,
    provider: MarketProviderRecord | undefined,
    now: Date = new Date()
  ): { status: AssetAvailabilityStatus; reason: string } {
    if (!asset.is_active || !asset.is_available) {
      return {
        status: 'UNAVAILABLE',
        reason: 'Asset is disabled or marked unavailable in database configuration.',
      };
    }

    if (!provider) {
      return {
        status: 'PROVIDER ERROR',
        reason: `Configured provider "${asset.provider_id}" not found.`,
      };
    }

    // Strict separation: OTC assets must only use an OTC provider, Live Forex must not use OTC provider
    if (asset.category === 'OTC' && provider.category !== 'OTC') {
      return {
        status: 'PROVIDER ERROR',
        reason: 'OTC asset must be mapped to an authorized OTC provider.',
      };
    }
    if (asset.category === 'LIVE_FOREX' && provider.category !== 'LIVE_FOREX') {
      return {
        status: 'PROVIDER ERROR',
        reason: 'Live Forex asset cannot use a non-Live-Forex provider.',
      };
    }

    if (!provider.is_authorized) {
      return {
        status: 'UNAVAILABLE',
        reason: `Provider "${provider.name}" is not authorized for ${asset.category}.`,
      };
    }

    if (provider.status === 'CONNECTING') {
      return {
        status: 'CONNECTING',
        reason: `Connecting to ${provider.name}...`,
      };
    }

    if (provider.status === 'ERROR') {
      return {
        status: 'PROVIDER ERROR',
        reason: provider.last_error || `${provider.name} reported a connection error.`,
      };
    }

    if (provider.status === 'UNAVAILABLE') {
      return {
        status: 'UNAVAILABLE',
        reason: provider.last_error || `${provider.name} is currently unavailable.`,
      };
    }

    const schedule = JSON.parse(asset.trading_session) as TradingSessionSchedule;
    const sessionEval = evaluateMarketSession(schedule, now);
    if (!sessionEval.isOpen) {
      return {
        status: 'MARKET CLOSED',
        reason: sessionEval.reason,
      };
    }

    return {
      status: 'AVAILABLE',
      reason: sessionEval.reason,
    };
  }

  enrichAsset(
    asset: AssetRecord,
    providerMap: Map<string, MarketProviderRecord>,
    lastSelectedAt?: string | null,
    now: Date = new Date()
  ): EnrichedAsset {
    const provider = providerMap.get(asset.provider_id);
    const { status, reason } = this.computeAssetStatus(asset, provider, now);
    const schedule = JSON.parse(asset.trading_session) as TradingSessionSchedule;

    return {
      id: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      category: asset.category,
      market_type: asset.market_type,
      provider_id: asset.provider_id,
      provider_symbol: asset.provider_symbol,
      icon: asset.icon,
      is_active: Boolean(asset.is_active),
      is_available: Boolean(asset.is_available),
      trading_session: schedule,
      display_order: asset.display_order,
      created_at: asset.created_at,
      updated_at: asset.updated_at,
      status,
      status_reason: reason,
      provider_name: provider?.name ?? 'Unassigned Provider',
      provider_status: provider?.status ?? 'UNAVAILABLE',
      is_otc: asset.category === 'OTC',
      last_selected_at: lastSelectedAt ?? null,
    };
  }

  /**
   * Requests market metadata & chart readiness from the configured provider
   * with timeout and retry handling. Never fabricates live prices.
   */
  async requestAssetMarketData(
    asset: AssetRecord,
    now: Date = new Date()
  ): Promise<ProviderFetchResult> {
    const provider = this.getProviderById(asset.provider_id);
    const maxRetries = provider?.max_retries ?? 2;
    const timeoutMs = provider?.timeout_ms ?? 3000;

    let attempts = 0;
    let lastResult: ProviderFetchResult | null = null;

    while (attempts <= maxRetries) {
      attempts++;
      const start = Date.now();
      try {
        const result = await this.executeWithTimeout(
          async () => {
            const computed = this.computeAssetStatus(asset, provider, now);
            const chartReady = computed.status === 'AVAILABLE';
            const supportedTimeframes = getSupportedTimeframesForCategory(asset.category);

            return {
              ok: chartReady,
              providerId: asset.provider_id,
              providerName: provider?.name ?? 'Unknown',
              providerSymbol: asset.provider_symbol,
              status: computed.status,
              reason: computed.reason,
              chartReady,
              supportedTimeframes,
              attempts,
              latencyMs: provider?.latency_ms ?? Date.now() - start,
              fetchedAt: new Date().toISOString(),
              isOtc: asset.category === 'OTC',
            };
          },
          timeoutMs
        );
        lastResult = result;
        if (result.ok || result.status === 'MARKET CLOSED' || result.status === 'UNAVAILABLE') {
          break;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Provider request timed out';
        lastResult = {
          ok: false,
          providerId: asset.provider_id,
          providerName: provider?.name ?? 'Unknown',
          providerSymbol: asset.provider_symbol,
          status: 'PROVIDER ERROR',
          reason: message,
          chartReady: false,
          supportedTimeframes: [],
          attempts,
          latencyMs: null,
          fetchedAt: new Date().toISOString(),
          isOtc: asset.category === 'OTC',
        };
      }
    }

    return lastResult!;
  }

  private executeWithTimeout<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Provider request timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      fn()
        .then((res) => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }
}

export function getSupportedTimeframesForCategory(category: MarketCategory): string[] {
  if (category === 'OTC') {
    return ['1m', '5m', '15m', '30m', '1H'];
  }
  return ['1m', '2m', '5m', '15m', '30m', '1H', '4H', '1D', '1W'];
}
