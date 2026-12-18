export type BrokerEnvironment = 'sandbox' | 'production';

export type BrokerConnectionState =
  | 'Not Configured'
  | 'Disconnected'
  | 'Connecting'
  | 'Connected'
  | 'Reconnecting'
  | 'Authentication Failed'
  | 'Rate Limited'
  | 'Unavailable';

export type BrokerAuthMethod = 'api_key' | 'oauth2' | 'signed_request' | 'session' | 'other';

export interface BrokerCapabilitiesManifest {
  market_data: boolean;
  assets: boolean;
  account_info: boolean;
  trade_history: boolean;
  order_execution: boolean;
}

export interface BrokerAdapterCredentials {
  environment: BrokerEnvironment;
  auth_method: BrokerAuthMethod;
  api_key?: string;
  api_secret?: string;
  access_token?: string;
  refresh_token?: string;
  session_token?: string;
  base_url?: string;
  expires_at?: string;
}

export interface NormalizedAsset {
  symbol: string;
  name: string;
  category: string;
  tradable: boolean;
  external_ref?: string;
}

export interface NormalizedMarketData {
  symbol: string;
  bid: number | null;
  ask: number | null;
  last_price: number | null;
  market_available: boolean;
  provider_timestamp: string;
  source_metadata?: Record<string, string | number | boolean | null>;
}

export interface NormalizedBrokerAccountInfo {
  external_account_id: string;
  status: string;
  currency: string;
  available_balance: number;
  account_type: string;
  source_note: 'external_broker_account';
}

export interface NormalizedBrokerResponse<T = unknown> {
  broker_id: string;
  external_broker_ref: string | null;
  operation: string;
  status: 'ok' | 'error';
  data: T | null;
  provider_timestamp: string | null;
  request_id: string;
  error_code: string | null;
  safe_error_message: string | null;
}

export class BrokerIntegrationError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly retryable: boolean;

  constructor(code: string, message: string, statusCode = 502, retryable = false) {
    super(message);
    this.name = 'BrokerIntegrationError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

export class BrokerCapabilityError extends BrokerIntegrationError {
  constructor(operation: string, brokerCode: string) {
    super(
      'UNSUPPORTED_CAPABILITY',
      `Operation "${operation}" is not supported or not enabled for broker "${brokerCode}".`,
      501,
      false
    );
    this.name = 'BrokerCapabilityError';
  }
}

export interface BrokerAdapter {
  readonly code: string;
  readonly capabilities: BrokerCapabilitiesManifest;

  connect(credentials: BrokerAdapterCredentials): Promise<{
    connected: boolean;
    external_ref?: string;
    provider_timestamp?: string;
  }>;

  disconnect(): Promise<void>;

  healthCheck(): Promise<{
    ok: boolean;
    provider_timestamp: string;
    external_ref?: string;
    latency_hint_ms?: number;
  }>;

  getSupportedAssets(): Promise<{
    assets: NormalizedAsset[];
    provider_timestamp: string;
    external_ref?: string;
  }>;

  getMarketData(symbol: string): Promise<{
    market_data: NormalizedMarketData;
    provider_timestamp: string;
    external_ref?: string;
  }>;

  getAccountInfo(userId: string): Promise<{
    account: NormalizedBrokerAccountInfo;
    provider_timestamp: string;
    external_ref?: string;
  }>;

  getTradeHistory?(userId: string): Promise<{
    trades: Array<Record<string, unknown>>;
    provider_timestamp: string;
    external_ref?: string;
  }>;

  submitOrder?(payload: Record<string, unknown>, idempotencyKey: string): Promise<never>;
  getOrderStatus?(externalOrderId: string): Promise<never>;
}
