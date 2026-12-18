import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { AdminService } from '../services/adminService.js';
import type { BrokerAdapterRegistry } from './adapterRegistry.js';
import {
  BrokerCapabilityError,
  BrokerIntegrationError,
  type BrokerAdapter,
  type BrokerAdapterCredentials,
  type BrokerAuthMethod,
  type BrokerConnectionState,
  type BrokerEnvironment,
  type NormalizedBrokerAccountInfo,
  type NormalizedAsset,
  type NormalizedMarketData,
  type NormalizedBrokerResponse,
} from './brokerAdapter.js';
import {
  decryptCredentialPayload,
  encryptCredentialPayload,
  maskSecret,
  sanitizeErrorMessage,
} from './credentialCrypto.js';

interface BrokerRow {
  id: string;
  code: string;
  display_name: string;
  status: string;
  connection_status: string;
  integration_type: string;
}

interface CredentialRow {
  id: string;
  broker_id: string;
  environment: BrokerEnvironment;
  auth_method: BrokerAuthMethod;
  key_label: string;
  encrypted_payload: string;
  iv: string;
  auth_tag: string;
  masked_preview: string;
  version: number;
  expires_at: string | null;
  rotated_at: string | null;
  updated_by: string;
  created_at: string;
  updated_at: string;
}

interface CircuitState {
  failures: number;
  openUntil: number;
}

export interface IntegrationOptions {
  timeoutMs?: number;
  rateLimitMaxPerMinute?: number;
  circuitFailureThreshold?: number;
  circuitCooldownMs?: number;
}

export class BrokerIntegrationService {
  private readonly db: DatabaseSync;
  private readonly adminService: AdminService;
  private readonly registry: BrokerAdapterRegistry;
  private readonly timeoutMs: number;
  private readonly rateLimitMaxPerMinute: number;
  private readonly circuitFailureThreshold: number;
  private readonly circuitCooldownMs: number;

  private readonly rateBuckets = new Map<string, number[]>();
  private readonly circuits = new Map<string, CircuitState>();

  constructor(
    db: DatabaseSync,
    adminService: AdminService,
    registry: BrokerAdapterRegistry,
    options?: IntegrationOptions
  ) {
    this.db = db;
    this.adminService = adminService;
    this.registry = registry;
    this.timeoutMs = options?.timeoutMs ?? 5000;
    this.rateLimitMaxPerMinute = options?.rateLimitMaxPerMinute ?? 60;
    this.circuitFailureThreshold = options?.circuitFailureThreshold ?? 3;
    this.circuitCooldownMs = options?.circuitCooldownMs ?? 30_000;
  }

  private getBrokerRow(brokerId: string): BrokerRow | null {
    return (
      (this.db
        .prepare('SELECT id, code, display_name, status, connection_status, integration_type FROM brokers WHERE id = ?')
        .get(brokerId) as BrokerRow | undefined) ?? null
    );
  }

  private recordEvent(
    brokerId: string,
    eventType: string,
    severity: 'info' | 'warning' | 'error',
    message: string,
    environment?: BrokerEnvironment,
    metadata?: Record<string, unknown>
  ): void {
    this.db
      .prepare(
        `INSERT INTO broker_integration_events (
          id, broker_id, environment, event_type, severity, message, metadata_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        brokerId,
        environment ?? null,
        eventType,
        severity,
        message.slice(0, 400),
        metadata ? JSON.stringify(metadata) : null,
        new Date().toISOString()
      );
  }

  private recordRequestLog(params: {
    requestId: string;
    brokerId: string;
    operation: string;
    status: 'ok' | 'error' | 'timeout' | 'rate_limited' | 'unsupported' | 'circuit_open';
    latencyMs: number;
    providerTimestamp?: string | null;
    errorCode?: string | null;
    safeErrorMessage?: string | null;
  }): void {
    this.db
      .prepare(
        `INSERT INTO broker_api_request_logs (
          id, request_id, broker_id, operation, status, latency_ms, provider_timestamp,
          error_code, safe_error_message, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        params.requestId,
        params.brokerId,
        params.operation,
        params.status,
        Math.max(0, Math.round(params.latencyMs)),
        params.providerTimestamp ?? null,
        params.errorCode ?? null,
        params.safeErrorMessage ?? null,
        new Date().toISOString()
      );
  }

  private checkRateLimit(brokerId: string): boolean {
    const now = Date.now();
    const windowStart = now - 60_000;
    const timestamps = (this.rateBuckets.get(brokerId) ?? []).filter((t) => t > windowStart);
    if (timestamps.length >= this.rateLimitMaxPerMinute) {
      this.rateBuckets.set(brokerId, timestamps);
      return false;
    }
    timestamps.push(now);
    this.rateBuckets.set(brokerId, timestamps);
    return true;
  }

  private isCircuitOpen(brokerId: string): boolean {
    const state = this.circuits.get(brokerId);
    if (!state) return false;
    if (state.openUntil > Date.now()) return true;
    return false;
  }

  private markSuccess(brokerId: string): void {
    this.circuits.delete(brokerId);
  }

  private markFailure(brokerId: string): boolean {
    const state = this.circuits.get(brokerId) ?? { failures: 0, openUntil: 0 };
    state.failures += 1;
    let opened = false;
    if (state.failures >= this.circuitFailureThreshold) {
      state.openUntil = Date.now() + this.circuitCooldownMs;
      opened = true;
    }
    this.circuits.set(brokerId, state);
    return opened;
  }

  private async runWithTimeout<T>(fn: () => Promise<T>, timeoutMs?: number): Promise<T> {
    const limit = timeoutMs ?? this.timeoutMs;
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        fn(),
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => {
            reject(
              new BrokerIntegrationError(
                'PROVIDER_TIMEOUT',
                `Broker API request timed out after ${limit}ms.`,
                504,
                true
              )
            );
          }, limit);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private buildErrorResponse<T>(
    brokerId: string,
    operation: string,
    requestId: string,
    errorCode: string,
    safeErrorMessage: string
  ): NormalizedBrokerResponse<T> {
    return {
      broker_id: brokerId,
      external_broker_ref: null,
      operation,
      status: 'error',
      data: null,
      provider_timestamp: null,
      request_id: requestId,
      error_code: errorCode,
      safe_error_message: safeErrorMessage,
    };
  }

  private upsertSession(
    brokerId: string,
    environment: BrokerEnvironment,
    status: BrokerConnectionState,
    extra?: {
      connectedAt?: string | null;
      disconnectedAt?: string | null;
      lastHealthCheckAt?: string | null;
      lastErrorCode?: string | null;
      lastErrorMessage?: string | null;
    }
  ): void {
    const now = new Date().toISOString();
    const existing = this.db
      .prepare('SELECT id, connected_at FROM broker_connection_sessions WHERE broker_id = ? AND environment = ? ORDER BY updated_at DESC LIMIT 1')
      .get(brokerId, environment) as { id: string; connected_at: string | null } | undefined;

    if (existing) {
      this.db
        .prepare(
          `UPDATE broker_connection_sessions
           SET status = ?,
               connected_at = COALESCE(?, connected_at),
               disconnected_at = COALESCE(?, disconnected_at),
               last_health_check_at = COALESCE(?, last_health_check_at),
               last_error_code = ?,
               last_error_message = ?,
               updated_at = ?
           WHERE id = ?`
        )
        .run(
          status,
          extra?.connectedAt ?? null,
          extra?.disconnectedAt ?? null,
          extra?.lastHealthCheckAt ?? null,
          extra?.lastErrorCode ?? null,
          extra?.lastErrorMessage ?? null,
          now,
          existing.id
        );
    } else {
      this.db
        .prepare(
          `INSERT INTO broker_connection_sessions (
            id, broker_id, environment, status, connected_at, disconnected_at,
            last_health_check_at, last_error_code, last_error_message, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          brokerId,
          environment,
          status,
          extra?.connectedAt ?? null,
          extra?.disconnectedAt ?? null,
          extra?.lastHealthCheckAt ?? null,
          extra?.lastErrorCode ?? null,
          extra?.lastErrorMessage ?? null,
          now
        );
    }

    // Mirror summary status back into PRD 17 brokers table when compatible
    const prd17Status =
      status === 'Connected'
        ? 'Connected'
        : status === 'Not Configured'
          ? 'Not Configured'
          : status === 'Disconnected'
            ? 'Not Connected'
            : 'Connection Failed';

    this.db
      .prepare('UPDATE brokers SET connection_status = ?, updated_at = ? WHERE id = ?')
      .run(prd17Status, now, brokerId);
  }

  saveCredentials(
    brokerId: string,
    input: {
      environment: BrokerEnvironment;
      auth_method: BrokerAuthMethod;
      key_label?: string;
      api_key?: string;
      api_secret?: string;
      access_token?: string;
      refresh_token?: string;
      session_token?: string;
      base_url?: string;
      expires_at?: string;
    },
    adminId: string
  ) {
    const broker = this.getBrokerRow(brokerId);
    if (!broker) return null;

    if (input.base_url && !input.base_url.startsWith('https://') && input.environment === 'production') {
      throw new BrokerIntegrationError(
        'INSECURE_TRANSPORT',
        'Production broker endpoints must use HTTPS (TLS).',
        400,
        false
      );
    }

    const secretPayload: Record<string, unknown> = {
      api_key: input.api_key ?? undefined,
      api_secret: input.api_secret ?? undefined,
      access_token: input.access_token ?? undefined,
      refresh_token: input.refresh_token ?? undefined,
      session_token: input.session_token ?? undefined,
      base_url: input.base_url ?? undefined,
    };

    const encrypted = encryptCredentialPayload(secretPayload);
    const preview = maskSecret(input.api_key || input.access_token || input.session_token || input.api_secret);
    const now = new Date().toISOString();
    const label = (input.key_label ?? `${broker.code}-${input.environment}`).trim();

    const existing = this.db
      .prepare('SELECT id, version FROM broker_api_credentials WHERE broker_id = ? AND environment = ?')
      .get(brokerId, input.environment) as { id: string; version: number } | undefined;

    if (existing) {
      this.db
        .prepare(
          `UPDATE broker_api_credentials
           SET auth_method = ?, key_label = ?, encrypted_payload = ?, iv = ?, auth_tag = ?,
               masked_preview = ?, version = ?, expires_at = ?, rotated_at = ?, updated_by = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          input.auth_method,
          label,
          encrypted.encrypted_payload,
          encrypted.iv,
          encrypted.auth_tag,
          preview,
          existing.version + 1,
          input.expires_at ?? null,
          now,
          adminId,
          now,
          existing.id
        );
    } else {
      this.db
        .prepare(
          `INSERT INTO broker_api_credentials (
            id, broker_id, environment, auth_method, key_label, encrypted_payload, iv, auth_tag,
            masked_preview, version, expires_at, rotated_at, updated_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, NULL, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          brokerId,
          input.environment,
          input.auth_method,
          label,
          encrypted.encrypted_payload,
          encrypted.iv,
          encrypted.auth_tag,
          preview,
          input.expires_at ?? null,
          adminId,
          now,
          now
        );
    }

    this.recordEvent(
      brokerId,
      existing ? 'CREDENTIALS_ROTATED' : 'CREDENTIALS_CONFIGURED',
      'info',
      `Encrypted ${input.environment} credentials saved for ${broker.code}.`,
      input.environment
    );

    this.adminService.logAudit({
      adminId,
      actionType: existing ? 'BROKER_CREDENTIALS_ROTATED' : 'BROKER_CREDENTIALS_CONFIGURED',
      targetRef: brokerId,
      metadata: { environment: input.environment, auth_method: input.auth_method, key_label: label },
      result: 'success',
    });

    return this.getCredentialMetadata(brokerId);
  }

  getCredentialMetadata(brokerId: string) {
    const broker = this.getBrokerRow(brokerId);
    if (!broker) return null;
    const rows = this.db
      .prepare(
        `SELECT id, broker_id, environment, auth_method, key_label, masked_preview,
                version, expires_at, rotated_at, updated_by, created_at, updated_at
         FROM broker_api_credentials WHERE broker_id = ? ORDER BY environment ASC`
      )
      .all(brokerId);
    return { broker_id: broker.id, credentials: rows };
  }

  private getDecryptedCredentials(
    brokerId: string,
    environment: BrokerEnvironment
  ): BrokerAdapterCredentials | null {
    const row = this.db
      .prepare('SELECT * FROM broker_api_credentials WHERE broker_id = ? AND environment = ?')
      .get(brokerId, environment) as CredentialRow | undefined;
    if (!row) return null;
    const payload = decryptCredentialPayload({
      encrypted_payload: row.encrypted_payload,
      iv: row.iv,
      auth_tag: row.auth_tag,
    });
    return {
      environment: row.environment,
      auth_method: row.auth_method,
      api_key: typeof payload.api_key === 'string' ? payload.api_key : undefined,
      api_secret: typeof payload.api_secret === 'string' ? payload.api_secret : undefined,
      access_token: typeof payload.access_token === 'string' ? payload.access_token : undefined,
      refresh_token: typeof payload.refresh_token === 'string' ? payload.refresh_token : undefined,
      session_token: typeof payload.session_token === 'string' ? payload.session_token : undefined,
      base_url: typeof payload.base_url === 'string' ? payload.base_url : undefined,
      expires_at: row.expires_at ?? undefined,
    };
  }

  getCapabilities(brokerId: string) {
    const broker = this.getBrokerRow(brokerId);
    if (!broker) return null;
    const adapter = this.registry.resolve(broker.code);
    return {
      broker_id: broker.id,
      broker_code: broker.code,
      adapter_registered: Boolean(adapter),
      order_execution_policy: 'disabled_by_default',
      capabilities: adapter
        ? adapter.capabilities
        : {
            market_data: false,
            assets: false,
            account_info: false,
            trade_history: false,
            order_execution: false,
          },
    };
  }

  getStatus(brokerId: string) {
    const broker = this.getBrokerRow(brokerId);
    if (!broker) return null;
    const adapter = this.registry.resolve(broker.code);
    const sessions = this.db
      .prepare('SELECT * FROM broker_connection_sessions WHERE broker_id = ? ORDER BY updated_at DESC LIMIT 5')
      .all(brokerId) as Array<Record<string, unknown>>;
    const latestSession = sessions[0] ?? null;
    const circuit = this.circuits.get(brokerId) ?? null;

    return {
      broker_id: broker.id,
      broker_code: broker.code,
      display_name: broker.display_name,
      adapter_registered: Boolean(adapter),
      connection_status: latestSession ? (latestSession.status as BrokerConnectionState) : 'Not Configured',
      environment: latestSession ? (latestSession.environment as BrokerEnvironment) : null,
      last_health_check_at: latestSession ? latestSession.last_health_check_at : null,
      last_error_code: latestSession ? latestSession.last_error_code : null,
      last_error_message: latestSession ? latestSession.last_error_message : null,
      circuit_open: this.isCircuitOpen(brokerId),
      circuit_failures: circuit?.failures ?? 0,
      sessions,
    };
  }

  async connect(
    brokerId: string,
    environment: BrokerEnvironment,
    adminId: string
  ): Promise<NormalizedBrokerResponse<{ connection_status: BrokerConnectionState }>> {
    const requestId = crypto.randomUUID();
    const start = Date.now();
    const broker = this.getBrokerRow(brokerId);
    if (!broker) {
      return this.buildErrorResponse(brokerId, 'connect', requestId, 'BROKER_NOT_FOUND', 'Broker not found.');
    }

    const adapter = this.registry.resolve(broker.code);
    if (!adapter) {
      this.upsertSession(brokerId, environment, 'Not Configured', {
        lastErrorCode: 'ADAPTER_NOT_CONFIGURED',
        lastErrorMessage: `No broker adapter is registered for "${broker.code}".`,
      });
      this.recordRequestLog({
        requestId,
        brokerId,
        operation: 'connect',
        status: 'unsupported',
        latencyMs: Date.now() - start,
        errorCode: 'ADAPTER_NOT_CONFIGURED',
        safeErrorMessage: `No broker adapter is registered for "${broker.code}".`,
      });
      return this.buildErrorResponse(
        brokerId,
        'connect',
        requestId,
        'ADAPTER_NOT_CONFIGURED',
        `No broker adapter is registered for "${broker.code}". Connection remains Not Configured.`
      );
    }

    const creds = this.getDecryptedCredentials(brokerId, environment);
    if (!creds) {
      this.upsertSession(brokerId, environment, 'Not Configured', {
        lastErrorCode: 'CREDENTIALS_MISSING',
        lastErrorMessage: `No encrypted ${environment} credentials configured.`,
      });
      return this.buildErrorResponse(
        brokerId,
        'connect',
        requestId,
        'CREDENTIALS_MISSING',
        `No ${environment} credentials are configured for "${broker.code}".`
      );
    }

    try {
      const result = await this.runWithTimeout(() => adapter.connect(creds));
      if (!result.connected) {
        this.upsertSession(brokerId, environment, 'Authentication Failed', {
          lastErrorCode: 'AUTH_FAILED',
          lastErrorMessage: 'Broker adapter declined connection.',
        });
        this.recordRequestLog({
          requestId,
          brokerId,
          operation: 'connect',
          status: 'error',
          latencyMs: Date.now() - start,
          errorCode: 'AUTH_FAILED',
          safeErrorMessage: 'Broker adapter declined connection.',
        });
        return this.buildErrorResponse(
          brokerId,
          'connect',
          requestId,
          'AUTH_FAILED',
          'Broker authentication failed.'
        );
      }

      const now = new Date().toISOString();
      this.markSuccess(brokerId);
      this.upsertSession(brokerId, environment, 'Connected', {
        connectedAt: now,
        lastHealthCheckAt: result.provider_timestamp ?? now,
        lastErrorCode: null,
        lastErrorMessage: null,
      });
      this.recordEvent(brokerId, 'CONNECTED', 'info', `Connected to ${broker.code} (${environment}).`, environment);
      this.recordRequestLog({
        requestId,
        brokerId,
        operation: 'connect',
        status: 'ok',
        latencyMs: Date.now() - start,
        providerTimestamp: result.provider_timestamp ?? now,
      });
      this.adminService.logAudit({
        adminId,
        actionType: 'BROKER_INTEGRATION_CONNECT',
        targetRef: brokerId,
        metadata: { environment },
        result: 'success',
      });

      return {
        broker_id: brokerId,
        external_broker_ref: result.external_ref ?? null,
        operation: 'connect',
        status: 'ok',
        data: { connection_status: 'Connected' },
        provider_timestamp: result.provider_timestamp ?? now,
        request_id: requestId,
        error_code: null,
        safe_error_message: null,
      };
    } catch (err) {
      const secrets = [creds.api_key, creds.api_secret, creds.access_token, creds.refresh_token, creds.session_token];
      const safeMsg = sanitizeErrorMessage(err instanceof Error ? err.message : 'Connection failed', secrets);
      const isTimeout = err instanceof BrokerIntegrationError && err.code === 'PROVIDER_TIMEOUT';
      const isRateLimited = err instanceof BrokerIntegrationError && err.code === 'RATE_LIMITED';
      const isAuth = err instanceof BrokerIntegrationError && err.code === 'AUTH_FAILED';
      const connState: BrokerConnectionState = isAuth
        ? 'Authentication Failed'
        : isRateLimited
          ? 'Rate Limited'
          : 'Unavailable';

      this.markFailure(brokerId);
      this.upsertSession(brokerId, environment, connState, {
        lastErrorCode: err instanceof BrokerIntegrationError ? err.code : 'CONNECTION_ERROR',
        lastErrorMessage: safeMsg,
      });
      this.recordEvent(brokerId, 'CONNECTION_ERROR', 'error', safeMsg, environment);
      this.recordRequestLog({
        requestId,
        brokerId,
        operation: 'connect',
        status: isTimeout ? 'timeout' : isRateLimited ? 'rate_limited' : 'error',
        latencyMs: Date.now() - start,
        errorCode: err instanceof BrokerIntegrationError ? err.code : 'CONNECTION_ERROR',
        safeErrorMessage: safeMsg,
      });
      return this.buildErrorResponse(
        brokerId,
        'connect',
        requestId,
        err instanceof BrokerIntegrationError ? err.code : 'CONNECTION_ERROR',
        safeMsg
      );
    }
  }

  async disconnect(
    brokerId: string,
    environment: BrokerEnvironment,
    adminId: string
  ): Promise<NormalizedBrokerResponse<{ connection_status: BrokerConnectionState }>> {
    const requestId = crypto.randomUUID();
    const start = Date.now();
    const broker = this.getBrokerRow(brokerId);
    if (!broker) {
      return this.buildErrorResponse(brokerId, 'disconnect', requestId, 'BROKER_NOT_FOUND', 'Broker not found.');
    }
    const adapter = this.registry.resolve(broker.code);
    if (adapter) {
      await this.runWithTimeout(() => adapter.disconnect()).catch(() => undefined);
    }
    const now = new Date().toISOString();
    this.upsertSession(brokerId, environment, adapter ? 'Disconnected' : 'Not Configured', {
      disconnectedAt: now,
    });
    this.recordEvent(brokerId, 'DISCONNECTED', 'info', `Disconnected ${broker.code} (${environment}).`, environment);
    this.recordRequestLog({
      requestId,
      brokerId,
      operation: 'disconnect',
      status: 'ok',
      latencyMs: Date.now() - start,
    });
    this.adminService.logAudit({
      adminId,
      actionType: 'BROKER_INTEGRATION_DISCONNECT',
      targetRef: brokerId,
      metadata: { environment },
      result: 'success',
    });

    return {
      broker_id: brokerId,
      external_broker_ref: null,
      operation: 'disconnect',
      status: 'ok',
      data: { connection_status: adapter ? 'Disconnected' : 'Not Configured' },
      provider_timestamp: now,
      request_id: requestId,
      error_code: null,
      safe_error_message: null,
    };
  }

  async healthCheck(
    brokerId: string,
    environment: BrokerEnvironment
  ): Promise<NormalizedBrokerResponse<{ ok: boolean; connection_status: BrokerConnectionState }>> {
    const requestId = crypto.randomUUID();
    const start = Date.now();
    const broker = this.getBrokerRow(brokerId);
    if (!broker) {
      return this.buildErrorResponse(brokerId, 'health_check', requestId, 'BROKER_NOT_FOUND', 'Broker not found.');
    }

    const adapter = this.registry.resolve(broker.code);
    if (!adapter) {
      this.upsertSession(brokerId, environment, 'Not Configured', {
        lastHealthCheckAt: new Date().toISOString(),
        lastErrorCode: 'ADAPTER_NOT_CONFIGURED',
        lastErrorMessage: `No broker adapter is registered for "${broker.code}".`,
      });
      return this.buildErrorResponse(
        brokerId,
        'health_check',
        requestId,
        'ADAPTER_NOT_CONFIGURED',
        `No broker adapter is registered for "${broker.code}".`
      );
    }

    if (this.isCircuitOpen(brokerId)) {
      this.recordRequestLog({
        requestId,
        brokerId,
        operation: 'health_check',
        status: 'circuit_open',
        latencyMs: 0,
        errorCode: 'CIRCUIT_OPEN',
        safeErrorMessage: 'Circuit breaker is open due to repeated provider failures.',
      });
      return this.buildErrorResponse(
        brokerId,
        'health_check',
        requestId,
        'CIRCUIT_OPEN',
        'Provider circuit breaker is temporarily open.'
      );
    }

    try {
      const check = await this.runWithTimeout(() => adapter.healthCheck());
      const now = new Date().toISOString();
      if (check.ok) {
        this.markSuccess(brokerId);
        this.upsertSession(brokerId, environment, 'Connected', {
          lastHealthCheckAt: check.provider_timestamp ?? now,
          lastErrorCode: null,
          lastErrorMessage: null,
        });
        this.recordRequestLog({
          requestId,
          brokerId,
          operation: 'health_check',
          status: 'ok',
          latencyMs: Date.now() - start,
          providerTimestamp: check.provider_timestamp ?? now,
        });
        return {
          broker_id: brokerId,
          external_broker_ref: check.external_ref ?? null,
          operation: 'health_check',
          status: 'ok',
          data: { ok: true, connection_status: 'Connected' },
          provider_timestamp: check.provider_timestamp ?? now,
          request_id: requestId,
          error_code: null,
          safe_error_message: null,
        };
      }
      this.markFailure(brokerId);
      this.upsertSession(brokerId, environment, 'Unavailable', {
        lastHealthCheckAt: check.provider_timestamp ?? now,
        lastErrorCode: 'HEALTH_CHECK_FAILED',
        lastErrorMessage: 'Provider reported unhealthy status.',
      });
      return this.buildErrorResponse(
        brokerId,
        'health_check',
        requestId,
        'HEALTH_CHECK_FAILED',
        'Provider reported unhealthy status.'
      );
    } catch (err) {
      const safeMsg = sanitizeErrorMessage(err instanceof Error ? err.message : 'Health check failed', []);
      const isTimeout = err instanceof BrokerIntegrationError && err.code === 'PROVIDER_TIMEOUT';
      this.markFailure(brokerId);
      this.upsertSession(brokerId, environment, 'Unavailable', {
        lastHealthCheckAt: new Date().toISOString(),
        lastErrorCode: isTimeout ? 'PROVIDER_TIMEOUT' : 'HEALTH_CHECK_ERROR',
        lastErrorMessage: safeMsg,
      });
      this.recordRequestLog({
        requestId,
        brokerId,
        operation: 'health_check',
        status: isTimeout ? 'timeout' : 'error',
        latencyMs: Date.now() - start,
        errorCode: isTimeout ? 'PROVIDER_TIMEOUT' : 'HEALTH_CHECK_ERROR',
        safeErrorMessage: safeMsg,
      });
      return this.buildErrorResponse(
        brokerId,
        'health_check',
        requestId,
        isTimeout ? 'PROVIDER_TIMEOUT' : 'HEALTH_CHECK_ERROR',
        safeMsg
      );
    }
  }

  private async guardOperation<T>(
    brokerId: string,
    operation: string,
    checkCapability: (adapter: BrokerAdapter) => boolean,
    executor: (adapter: BrokerAdapter) => Promise<{
      data: T;
      provider_timestamp: string;
      external_ref?: string;
    }>
  ): Promise<{ httpStatus: number; body: NormalizedBrokerResponse<T> }> {
    const requestId = crypto.randomUUID();
    const start = Date.now();
    const broker = this.getBrokerRow(brokerId);
    if (!broker) {
      return {
        httpStatus: 404,
        body: this.buildErrorResponse(brokerId, operation, requestId, 'BROKER_NOT_FOUND', 'Broker not found.'),
      };
    }

    const adapter = this.registry.resolve(broker.code);
    if (!adapter) {
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: 'unsupported',
        latencyMs: 0,
        errorCode: 'ADAPTER_NOT_CONFIGURED',
        safeErrorMessage: `No adapter registered for "${broker.code}".`,
      });
      return {
        httpStatus: 503,
        body: this.buildErrorResponse(
          brokerId,
          operation,
          requestId,
          'ADAPTER_NOT_CONFIGURED',
          `No broker adapter is configured for "${broker.code}".`
        ),
      };
    }

    if (!checkCapability(adapter)) {
      const capErr = new BrokerCapabilityError(operation, broker.code);
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: 'unsupported',
        latencyMs: 0,
        errorCode: capErr.code,
        safeErrorMessage: capErr.message,
      });
      return {
        httpStatus: 501,
        body: this.buildErrorResponse(brokerId, operation, requestId, capErr.code, capErr.message),
      };
    }

    if (this.isCircuitOpen(brokerId)) {
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: 'circuit_open',
        latencyMs: 0,
        errorCode: 'CIRCUIT_OPEN',
        safeErrorMessage: 'Circuit breaker open.',
      });
      return {
        httpStatus: 503,
        body: this.buildErrorResponse(
          brokerId,
          operation,
          requestId,
          'CIRCUIT_OPEN',
          'Provider circuit breaker is temporarily open.'
        ),
      };
    }

    if (!this.checkRateLimit(brokerId)) {
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: 'rate_limited',
        latencyMs: 0,
        errorCode: 'RATE_LIMITED',
        safeErrorMessage: 'Broker API rate limit exceeded.',
      });
      return {
        httpStatus: 429,
        body: this.buildErrorResponse(
          brokerId,
          operation,
          requestId,
          'RATE_LIMITED',
          'Rate limit exceeded for this broker integration.'
        ),
      };
    }

    try {
      const result = await this.runWithTimeout(() => executor(adapter));
      this.markSuccess(brokerId);
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: 'ok',
        latencyMs: Date.now() - start,
        providerTimestamp: result.provider_timestamp,
      });
      return {
        httpStatus: 200,
        body: {
          broker_id: brokerId,
          external_broker_ref: result.external_ref ?? null,
          operation,
          status: 'ok',
          data: result.data,
          provider_timestamp: result.provider_timestamp,
          request_id: requestId,
          error_code: null,
          safe_error_message: null,
        },
      };
    } catch (err) {
      const safeMsg = sanitizeErrorMessage(err instanceof Error ? err.message : 'Provider request failed', []);
      const isTimeout = err instanceof BrokerIntegrationError && err.code === 'PROVIDER_TIMEOUT';
      const isRateLimited = err instanceof BrokerIntegrationError && err.code === 'RATE_LIMITED';
      const httpStatus = err instanceof BrokerIntegrationError ? err.statusCode : 502;
      if (!isRateLimited) {
        this.markFailure(brokerId);
      }
      this.recordRequestLog({
        requestId,
        brokerId,
        operation,
        status: isTimeout ? 'timeout' : isRateLimited ? 'rate_limited' : 'error',
        latencyMs: Date.now() - start,
        errorCode: err instanceof BrokerIntegrationError ? err.code : 'PROVIDER_ERROR',
        safeErrorMessage: safeMsg,
      });
      return {
        httpStatus,
        body: this.buildErrorResponse(
          brokerId,
          operation,
          requestId,
          err instanceof BrokerIntegrationError ? err.code : 'PROVIDER_ERROR',
          safeMsg
        ),
      };
    }
  }

  async getAssets(brokerId: string) {
    return this.guardOperation<{ assets: NormalizedAsset[] }>(
      brokerId,
      'get_supported_assets',
      (adapter) => adapter.capabilities.assets,
      async (adapter) => {
        const res = await adapter.getSupportedAssets();
        this.db
          .prepare(
            `INSERT INTO broker_data_sync_history (
              id, broker_id, sync_type, status, records_count, provider_timestamp, freshness_seconds, error_message, created_at
            ) VALUES (?, ?, 'assets', 'ok', ?, ?, 0, NULL, ?)`
          )
          .run(crypto.randomUUID(), brokerId, res.assets.length, res.provider_timestamp, new Date().toISOString());
        return {
          data: { assets: res.assets },
          provider_timestamp: res.provider_timestamp,
          external_ref: res.external_ref,
        };
      }
    );
  }

  async getMarketData(brokerId: string, symbol: string) {
    return this.guardOperation<NormalizedMarketData>(
      brokerId,
      'get_market_data',
      (adapter) => adapter.capabilities.market_data,
      async (adapter) => {
        const res = await adapter.getMarketData(symbol);
        const md = res.market_data;
        if (!md || typeof md.symbol !== 'string' || !md.provider_timestamp) {
          throw new BrokerIntegrationError(
            'INVALID_PROVIDER_PAYLOAD',
            'Provider returned invalid market data schema.',
            502,
            false
          );
        }
        return {
          data: md,
          provider_timestamp: res.provider_timestamp,
          external_ref: res.external_ref,
        };
      }
    );
  }

  async getAccountInfo(brokerId: string, userId: string) {
    return this.guardOperation<NormalizedBrokerAccountInfo>(
      brokerId,
      'get_account_info',
      (adapter) => adapter.capabilities.account_info,
      async (adapter) => {
        const res = await adapter.getAccountInfo(userId);
        return {
          data: {
            ...res.account,
            source_note: 'external_broker_account',
          },
          provider_timestamp: res.provider_timestamp,
          external_ref: res.external_ref,
        };
      }
    );
  }

  listLogs(limit = 100, brokerId?: string) {
    const safeLimit = Math.min(Math.max(1, limit), 200);
    const logs = brokerId
      ? this.db
          .prepare('SELECT * FROM broker_api_request_logs WHERE broker_id = ? ORDER BY created_at DESC LIMIT ?')
          .all(brokerId, safeLimit)
      : this.db
          .prepare('SELECT * FROM broker_api_request_logs ORDER BY created_at DESC LIMIT ?')
          .all(safeLimit);
    return { logs };
  }

  getMetrics() {
    const totals = this.db
      .prepare(
        `SELECT
          COUNT(*) AS total_requests,
          SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS ok_count,
          SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS error_count,
          SUM(CASE WHEN status = 'timeout' THEN 1 ELSE 0 END) AS timeout_count,
          SUM(CASE WHEN status = 'rate_limited' THEN 1 ELSE 0 END) AS rate_limited_count,
          SUM(CASE WHEN status = 'unsupported' THEN 1 ELSE 0 END) AS unsupported_count,
          SUM(CASE WHEN status = 'circuit_open' THEN 1 ELSE 0 END) AS circuit_open_count,
          AVG(latency_ms) AS avg_latency_ms
         FROM broker_api_request_logs`
      )
      .get() as Record<string, number | null>;

    const brokerSummary = this.db
      .prepare(
        `SELECT
          COUNT(*) AS registered_brokers,
          SUM(CASE WHEN connection_status = 'Connected' THEN 1 ELSE 0 END) AS connected_brokers,
          SUM(CASE WHEN connection_status = 'Not Configured' THEN 1 ELSE 0 END) AS not_configured_brokers
         FROM brokers`
      )
      .get() as Record<string, number | null>;

    return {
      registered_adapters: this.registry.listRegisteredCodes(),
      brokers: {
        registered: Number(brokerSummary?.registered_brokers ?? 0),
        connected: Number(brokerSummary?.connected_brokers ?? 0),
        not_configured: Number(brokerSummary?.not_configured_brokers ?? 0),
      },
      requests: {
        total: Number(totals?.total_requests ?? 0),
        ok: Number(totals?.ok_count ?? 0),
        error: Number(totals?.error_count ?? 0),
        timeout: Number(totals?.timeout_count ?? 0),
        rate_limited: Number(totals?.rate_limited_count ?? 0),
        unsupported: Number(totals?.unsupported_count ?? 0),
        circuit_open: Number(totals?.circuit_open_count ?? 0),
        avg_latency_ms: Math.round(Number(totals?.avg_latency_ms ?? 0)),
      },
      order_execution_policy: 'disabled_by_default',
    };
  }
}
