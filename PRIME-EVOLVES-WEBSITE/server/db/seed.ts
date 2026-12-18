import type { DatabaseSync } from 'node:sqlite';
import type { MarketCategory, TradingSessionSchedule } from '../types/market.js';

interface SeedProvider {
  id: string;
  name: string;
  category: MarketCategory;
  is_authorized: number;
  status: 'CONNECTED' | 'UNAVAILABLE' | 'CONNECTING' | 'ERROR';
  latency_ms: number;
  timeout_ms: number;
  max_retries: number;
}

interface SeedAsset {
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
  trading_session: TradingSessionSchedule;
  display_order: number;
}

const SESSION_24_5: TradingSessionSchedule = {
  mode: '24/5',
  timezone: 'UTC',
  description: 'Sun 22:00 UTC – Fri 22:00 UTC',
  activeDays: [1, 2, 3, 4, 5],
};

const SESSION_24_7: TradingSessionSchedule = {
  mode: '24/7',
  timezone: 'UTC',
  description: '24/7 Continuous Session',
  activeDays: [0, 1, 2, 3, 4, 5, 6],
};

const SESSION_OTC_24_7: TradingSessionSchedule = {
  mode: 'OTC_24_7',
  timezone: 'UTC',
  description: 'Authorized OTC Feed · 24/7',
  activeDays: [0, 1, 2, 3, 4, 5, 6],
};

const SESSION_COMMODITIES: TradingSessionSchedule = {
  mode: 'COMMODITIES_GLOBAL',
  timezone: 'UTC',
  description: 'Sun 23:00 UTC – Fri 22:00 UTC (Daily 1h break)',
  activeDays: [1, 2, 3, 4, 5],
};

const SESSION_US_EQUITIES: TradingSessionSchedule = {
  mode: 'US_EQUITIES',
  timezone: 'UTC',
  description: 'Mon–Fri 14:30 – 21:00 UTC',
  openUtc: '14:30',
  closeUtc: '21:00',
  activeDays: [1, 2, 3, 4, 5],
};

const SESSION_EU_INDICES: TradingSessionSchedule = {
  mode: 'EU_INDICES',
  timezone: 'UTC',
  description: 'Mon–Fri 08:00 – 16:30 UTC',
  openUtc: '08:00',
  closeUtc: '16:30',
  activeDays: [1, 2, 3, 4, 5],
};

const SESSION_JP_INDICES: TradingSessionSchedule = {
  mode: 'JP_INDICES',
  timezone: 'UTC',
  description: 'Mon–Fri 00:00 – 06:00 UTC',
  openUtc: '00:00',
  closeUtc: '06:00',
  activeDays: [1, 2, 3, 4, 5],
};

export const SEED_PROVIDERS: SeedProvider[] = [
  {
    id: 'fx-live-feed',
    name: 'PrimeFX Institutional Feed',
    category: 'LIVE_FOREX',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 18,
    timeout_ms: 2500,
    max_retries: 2,
  },
  {
    id: 'otc-prime-feed',
    name: 'PrimeOTC Authorized Engine',
    category: 'OTC',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 24,
    timeout_ms: 2500,
    max_retries: 2,
  },
  {
    id: 'crypto-exchange-feed',
    name: 'PrimeCrypto Aggregator',
    category: 'CRYPTO',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 22,
    timeout_ms: 2500,
    max_retries: 2,
  },
  {
    id: 'commodities-feed',
    name: 'PrimeMetals & Energy Feed',
    category: 'COMMODITIES',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 29,
    timeout_ms: 3000,
    max_retries: 2,
  },
  {
    id: 'equities-feed',
    name: 'PrimeEquities Direct Feed',
    category: 'STOCKS',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 31,
    timeout_ms: 3000,
    max_retries: 2,
  },
  {
    id: 'indices-feed',
    name: 'PrimeIndices Global Feed',
    category: 'INDICES',
    is_authorized: 1,
    status: 'CONNECTED',
    latency_ms: 27,
    timeout_ms: 3000,
    max_retries: 2,
  },
];

export const SEED_ASSETS: SeedAsset[] = [
  // A. LIVE FOREX (Major, Minor, Cross)
  { id: 'fx-eur-usd', symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:EURUSD', icon: '🇪🇺🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 1 },
  { id: 'fx-gbp-usd', symbol: 'GBP/USD', name: 'British Pound / US Dollar', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:GBPUSD', icon: '🇬🇧🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 2 },
  { id: 'fx-usd-jpy', symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:USDJPY', icon: '🇺🇸🇯🇵', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 3 },
  { id: 'fx-usd-chf', symbol: 'USD/CHF', name: 'US Dollar / Swiss Franc', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:USDCHF', icon: '🇺🇸🇨🇭', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 4 },
  { id: 'fx-aud-usd', symbol: 'AUD/USD', name: 'Australian Dollar / US Dollar', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:AUDUSD', icon: '🇦🇺🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 5 },
  { id: 'fx-nzd-usd', symbol: 'NZD/USD', name: 'New Zealand Dollar / US Dollar', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:NZDUSD', icon: '🇳🇿🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 6 },
  { id: 'fx-usd-cad', symbol: 'USD/CAD', name: 'US Dollar / Canadian Dollar', category: 'LIVE_FOREX', market_type: 'Live Forex · Major', provider_id: 'fx-live-feed', provider_symbol: 'FX:USDCAD', icon: '🇺🇸🇨🇦', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 7 },
  { id: 'fx-eur-gbp', symbol: 'EUR/GBP', name: 'Euro / British Pound', category: 'LIVE_FOREX', market_type: 'Live Forex · Minor', provider_id: 'fx-live-feed', provider_symbol: 'FX:EURGBP', icon: '🇪🇺🇬🇧', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 8 },
  { id: 'fx-eur-jpy', symbol: 'EUR/JPY', name: 'Euro / Japanese Yen', category: 'LIVE_FOREX', market_type: 'Live Forex · Cross', provider_id: 'fx-live-feed', provider_symbol: 'FX:EURJPY', icon: '🇪🇺🇯🇵', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 9 },
  { id: 'fx-gbp-jpy', symbol: 'GBP/JPY', name: 'British Pound / Japanese Yen', category: 'LIVE_FOREX', market_type: 'Live Forex · Cross', provider_id: 'fx-live-feed', provider_symbol: 'FX:GBPJPY', icon: '🇬🇧🇯🇵', is_active: 1, is_available: 1, trading_session: SESSION_24_5, display_order: 10 },

  // B. OTC MARKET (Strictly separated from Live Forex, authorized OTC provider only)
  { id: 'otc-eur-usd', symbol: 'EUR/USD-OTC', name: 'Euro / US Dollar (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:EURUSD', icon: '🇪🇺🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 1 },
  { id: 'otc-gbp-usd', symbol: 'GBP/USD-OTC', name: 'British Pound / US Dollar (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:GBPUSD', icon: '🇬🇧🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 2 },
  { id: 'otc-usd-jpy', symbol: 'USD/JPY-OTC', name: 'US Dollar / Japanese Yen (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:USDJPY', icon: '🇺🇸🇯🇵', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 3 },
  { id: 'otc-aud-cad', symbol: 'AUD/CAD-OTC', name: 'Australian Dollar / Canadian Dollar (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:AUDCAD', icon: '🇦🇺🇨🇦', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 4 },
  { id: 'otc-xau-usd', symbol: 'XAU/USD-OTC', name: 'Gold / US Dollar (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:XAUUSD', icon: '🥇', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 5 },
  { id: 'otc-btc-usd', symbol: 'BTC/USD-OTC', name: 'Bitcoin / US Dollar (OTC)', category: 'OTC', market_type: 'OTC Market', provider_id: 'otc-prime-feed', provider_symbol: 'OTC:BTCUSD', icon: '₿', is_active: 1, is_available: 1, trading_session: SESSION_OTC_24_7, display_order: 6 },

  // C. CRYPTOCURRENCIES
  { id: 'crypto-btc-usd', symbol: 'BTC/USD', name: 'Bitcoin / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:BTCUSD', icon: '₿', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 1 },
  { id: 'crypto-eth-usd', symbol: 'ETH/USD', name: 'Ethereum / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:ETHUSD', icon: 'Ξ', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 2 },
  { id: 'crypto-ltc-usd', symbol: 'LTC/USD', name: 'Litecoin / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:LTCUSD', icon: 'Ł', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 3 },
  { id: 'crypto-xrp-usd', symbol: 'XRP/USD', name: 'Ripple / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:XRPUSD', icon: '✕', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 4 },
  { id: 'crypto-bch-usd', symbol: 'BCH/USD', name: 'Bitcoin Cash / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:BCHUSD', icon: 'Ƀ', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 5 },
  { id: 'crypto-ada-usd', symbol: 'ADA/USD', name: 'Cardano / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:ADAUSD', icon: '₳', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 6 },
  { id: 'crypto-sol-usd', symbol: 'SOL/USD', name: 'Solana / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:SOLUSD', icon: '◎', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 7 },
  { id: 'crypto-doge-usd', symbol: 'DOGE/USD', name: 'Dogecoin / US Dollar', category: 'CRYPTO', market_type: 'Crypto', provider_id: 'crypto-exchange-feed', provider_symbol: 'CRYPTO:DOGEUSD', icon: 'Ð', is_active: 1, is_available: 1, trading_session: SESSION_24_7, display_order: 8 },

  // D. COMMODITIES
  { id: 'comm-xau-usd', symbol: 'XAU/USD', name: 'Gold / US Dollar', category: 'COMMODITIES', market_type: 'Commodity · Metal', provider_id: 'commodities-feed', provider_symbol: 'COMMOD:XAUUSD', icon: '🥇', is_active: 1, is_available: 1, trading_session: SESSION_COMMODITIES, display_order: 1 },
  { id: 'comm-xag-usd', symbol: 'XAG/USD', name: 'Silver / US Dollar', category: 'COMMODITIES', market_type: 'Commodity · Metal', provider_id: 'commodities-feed', provider_symbol: 'COMMOD:XAGUSD', icon: '🥈', is_active: 1, is_available: 1, trading_session: SESSION_COMMODITIES, display_order: 2 },
  { id: 'comm-crude-oil', symbol: 'USOIL', name: 'Crude Oil (WTI)', category: 'COMMODITIES', market_type: 'Commodity · Energy', provider_id: 'commodities-feed', provider_symbol: 'COMMOD:WTI', icon: '🛢️', is_active: 1, is_available: 1, trading_session: SESSION_COMMODITIES, display_order: 3 },
  { id: 'comm-brent-oil', symbol: 'UKOIL', name: 'Brent Oil', category: 'COMMODITIES', market_type: 'Commodity · Energy', provider_id: 'commodities-feed', provider_symbol: 'COMMOD:BRENT', icon: '🛢️', is_active: 1, is_available: 1, trading_session: SESSION_COMMODITIES, display_order: 4 },
  { id: 'comm-nat-gas', symbol: 'NATGAS', name: 'Natural Gas', category: 'COMMODITIES', market_type: 'Commodity · Energy', provider_id: 'commodities-feed', provider_symbol: 'COMMOD:NGAS', icon: '🔥', is_active: 1, is_available: 1, trading_session: SESSION_COMMODITIES, display_order: 5 },

  // E. STOCKS
  { id: 'stock-aapl', symbol: 'AAPL', name: 'Apple Inc.', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:AAPL', icon: '🍎', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 1 },
  { id: 'stock-msft', symbol: 'MSFT', name: 'Microsoft Corporation', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:MSFT', icon: '🪟', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 2 },
  { id: 'stock-tsla', symbol: 'TSLA', name: 'Tesla Inc.', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:TSLA', icon: '⚡', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 3 },
  { id: 'stock-amzn', symbol: 'AMZN', name: 'Amazon.com Inc.', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:AMZN', icon: '📦', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 4 },
  { id: 'stock-nvda', symbol: 'NVDA', name: 'NVIDIA Corporation', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:NVDA', icon: '🟩', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 5 },
  { id: 'stock-googl', symbol: 'GOOGL', name: 'Google (Alphabet Inc.)', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:GOOGL', icon: '🔍', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 6 },
  { id: 'stock-meta', symbol: 'META', name: 'Meta Platforms Inc.', category: 'STOCKS', market_type: 'Stock · US Equity', provider_id: 'equities-feed', provider_symbol: 'NASDAQ:META', icon: '♾️', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 7 },

  // F. INDICES
  { id: 'idx-sp500', symbol: 'SPX500', name: 'S&P 500', category: 'INDICES', market_type: 'Index · US', provider_id: 'indices-feed', provider_symbol: 'INDEX:SPX', icon: '🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 1 },
  { id: 'idx-nas100', symbol: 'NAS100', name: 'NASDAQ 100', category: 'INDICES', market_type: 'Index · US', provider_id: 'indices-feed', provider_symbol: 'INDEX:NDX', icon: '🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 2 },
  { id: 'idx-dow', symbol: 'US30', name: 'Dow Jones', category: 'INDICES', market_type: 'Index · US', provider_id: 'indices-feed', provider_symbol: 'INDEX:DJI', icon: '🇺🇸', is_active: 1, is_available: 1, trading_session: SESSION_US_EQUITIES, display_order: 3 },
  { id: 'idx-ftse100', symbol: 'UK100', name: 'FTSE 100', category: 'INDICES', market_type: 'Index · UK', provider_id: 'indices-feed', provider_symbol: 'INDEX:UKX', icon: '🇬🇧', is_active: 1, is_available: 1, trading_session: SESSION_EU_INDICES, display_order: 4 },
  { id: 'idx-dax40', symbol: 'GER40', name: 'DAX 40', category: 'INDICES', market_type: 'Index · DE', provider_id: 'indices-feed', provider_symbol: 'INDEX:DAX', icon: '🇩🇪', is_active: 1, is_available: 1, trading_session: SESSION_EU_INDICES, display_order: 5 },
  { id: 'idx-nikkei225', symbol: 'JPN225', name: 'Nikkei 225', category: 'INDICES', market_type: 'Index · JP', provider_id: 'indices-feed', provider_symbol: 'INDEX:N225', icon: '🇯🇵', is_active: 1, is_available: 1, trading_session: SESSION_JP_INDICES, display_order: 6 },
];

export function seedMarketDatabase(db: DatabaseSync): { providersInserted: number; assetsInserted: number } {
  const now = new Date().toISOString();

  // Check existing records before inserting — never overwrite existing records
  const checkProvider = db.prepare('SELECT id FROM market_providers WHERE id = ?');
  const insertProvider = db.prepare(`
    INSERT INTO market_providers (
      id, name, category, is_authorized, status, latency_ms, timeout_ms, max_retries,
      last_checked_at, last_error, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
  `);

  const checkAsset = db.prepare('SELECT id FROM assets WHERE id = ? OR symbol = ?');
  const insertAsset = db.prepare(`
    INSERT INTO assets (
      id, symbol, name, category, market_type, provider_id, provider_symbol,
      icon, is_active, is_available, trading_session, display_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let providersInserted = 0;
  let assetsInserted = 0;

  db.exec('BEGIN');
  try {
    for (const p of SEED_PROVIDERS) {
      const existing = checkProvider.get(p.id);
      if (!existing) {
        insertProvider.run(
          p.id,
          p.name,
          p.category,
          p.is_authorized,
          p.status,
          p.latency_ms,
          p.timeout_ms,
          p.max_retries,
          now,
          now,
          now
        );
        providersInserted++;
      }
    }

    for (const a of SEED_ASSETS) {
      const existing = checkAsset.get(a.id, a.symbol);
      if (!existing) {
        insertAsset.run(
          a.id,
          a.symbol,
          a.name,
          a.category,
          a.market_type,
          a.provider_id,
          a.provider_symbol,
          a.icon,
          a.is_active,
          a.is_available,
          JSON.stringify(a.trading_session),
          a.display_order,
          now,
          now
        );
        assetsInserted++;
      }
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return { providersInserted, assetsInserted };
}
