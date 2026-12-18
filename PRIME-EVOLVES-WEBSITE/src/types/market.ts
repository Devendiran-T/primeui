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
  mode: string;
  timezone: string;
  description: string;
  openUtc?: string;
  closeUtc?: string;
  activeDays?: number[];
}

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  category: MarketCategory;
  market_type: string;
  provider_id: string;
  provider_symbol: string;
  icon: string;
  is_active: boolean;
  is_available: boolean;
  trading_session: TradingSessionSchedule;
  display_order: number;
  created_at: string;
  updated_at: string;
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

export interface MarketProviderInfo {
  id: string;
  name: string;
  category: MarketCategory;
  is_authorized: boolean;
  status: ProviderConnectionStatus;
  latency_ms: number | null;
  timeout_ms: number;
  max_retries: number;
  last_checked_at: string;
  last_error: string | null;
}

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

export interface SelectAssetResponse {
  asset: MarketAsset;
  providerData: ProviderFetchResult;
}

export type AvailabilityFilter = 'ALL' | 'AVAILABLE' | 'UNAVAILABLE';
export type AssetSortOption = 'order' | 'alpha' | 'recent' | 'category';

export type ChartType = 'candlestick' | 'line' | 'area';

export interface CandlePoint {
  time: number;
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

export type DrawingToolType =
  | 'trend_line'
  | 'horizontal_line'
  | 'vertical_line'
  | 'ray'
  | 'rectangle'
  | 'fibonacci'
  | 'text'
  | 'brush';

export type ActiveDrawingTool = DrawingToolType | 'select' | 'crosshair' | null;

export interface DrawingPoint {
  time: number;
  price: number;
}

export interface DrawingStyle {
  color: string;
  lineWidth: number;
}

export interface ChartDrawing {
  id: string;
  user_id: string;
  asset_id: string;
  timeframe: string;
  tool_type: DrawingToolType;
  points: DrawingPoint[];
  style: DrawingStyle;
  text: string | null;
  created_at: string;
  updated_at: string;
}

export interface CrosshairReadout {
  time: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  cursorPrice: number | null;
}
