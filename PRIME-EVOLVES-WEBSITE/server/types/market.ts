export type MarketCategory =
  | 'LIVE_FOREX'
  | 'OTC'
  | 'CRYPTO'
  | 'COMMODITIES'
  | 'STOCKS'
  | 'INDICES';

export type AssetAvailabilityStatus =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'CONNECTING'
  | 'MARKET CLOSED'
  | 'PROVIDER ERROR';

export type ProviderConnectionStatus =
  | 'CONNECTED'
  | 'UNAVAILABLE'
  | 'CONNECTING'
  | 'ERROR';

export interface TradingSessionSchedule {
  /** e.g. '24/5', '24/7', 'US_EQUITIES', 'EU_INDICES', 'JP_INDICES', 'COMMODITIES_GLOBAL' */
  mode: string;
  timezone: string;
  /** Days of week open in UTC (0=Sun .. 6=Sat) or custom window */
  description: string;
  /** Optional open/close UTC hours for daily sessions (HH:MM) */
  openUtc?: string;
  closeUtc?: string;
  /** Days active (0=Sun..6=Sat) */
  activeDays?: number[];
}

export interface MarketProviderRecord {
  id: string;
  name: string;
  category: MarketCategory;
  is_authorized: number;
  status: ProviderConnectionStatus;
  latency_ms: number | null;
  timeout_ms: number;
  max_retries: number;
  last_checked_at: string;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface AssetRecord {
  id: string;
  symbol: string;
  name: string;
  category: MarketCategory;
  market_type: string;
  provider_id: string;
  provider_symbol: string;
  icon: string;
  is_active: number;
  is_available: number;
  trading_session: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface EnrichedAsset extends Omit<AssetRecord, 'is_active' | 'is_available' | 'trading_session'> {
  is_active: boolean;
  is_available: boolean;
  trading_session: TradingSessionSchedule;
  status: AssetAvailabilityStatus;
  status_reason: string;
  provider_name: string;
  provider_status: ProviderConnectionStatus;
  is_otc: boolean;
  last_selected_at?: string | null;
}

export interface MarketEngineInfo {
  id: MarketCategory;
  label: string;
  shortLabel: string;
  description: string;
  provider_id: string;
  provider_name: string;
  provider_status: ProviderConnectionStatus;
  is_authorized: boolean;
  total_assets: number;
  available_assets: number;
  is_otc: boolean;
}
