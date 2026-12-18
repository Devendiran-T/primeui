import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, KeyRound, Plug, RefreshCw, ShieldAlert } from 'lucide-react';
import { getStoredAdminToken } from '../../services/adminApi';

interface BrokerListItem {
  id: string;
  code: string;
  display_name: string;
  status: string;
  connection_status: string;
}

interface IntegrationMetrics {
  registered_adapters: string[];
  brokers: { registered: number; connected: number; not_configured: number };
  requests: {
    total: number;
    ok: number;
    error: number;
    timeout: number;
    rate_limited: number;
    unsupported: number;
    circuit_open: number;
    avg_latency_ms: number;
  };
  order_execution_policy: string;
}

interface IntegrationStatus {
  broker_id: string;
  broker_code: string;
  display_name: string;
  adapter_registered: boolean;
  connection_status: string;
  environment: string | null;
  last_health_check_at: string | null;
  last_error_code: string | null;
  last_error_message: string | null;
  circuit_open: boolean;
  circuit_failures: number;
}

interface CredentialMeta {
  id: string;
  environment: 'sandbox' | 'production';
  auth_method: string;
  key_label: string;
  masked_preview: string;
  version: number;
  updated_at: string;
}

interface RequestLog {
  id: string;
  request_id: string;
  broker_id: string;
  operation: string;
  status: string;
  latency_ms: number;
  error_code: string | null;
  safe_error_message: string | null;
  created_at: string;
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredAdminToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof body?.error === 'string'
        ? body.error
        : typeof body?.safe_error_message === 'string'
          ? body.safe_error_message
          : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return body as T;
}

export const AdminBrokerIntegrationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<IntegrationMetrics | null>(null);
  const [brokers, setBrokers] = useState<BrokerListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [capabilities, setCapabilities] = useState<Record<string, boolean> | null>(null);
  const [credentials, setCredentials] = useState<CredentialMeta[]>([]);
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Credential form (never displays stored secrets back)
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [authMethod, setAuthMethod] = useState('api_key');
  const [keyLabel, setKeyLabel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const [m, b, l] = await Promise.all([
        apiFetch<IntegrationMetrics>('/api/v1/admin/broker-integrations/metrics'),
        apiFetch<{ brokers: BrokerListItem[] }>('/api/v1/admin/brokers'),
        apiFetch<{ logs: RequestLog[] }>('/api/v1/admin/broker-integrations/logs?limit=25'),
      ]);
      setMetrics(m);
      setBrokers(b.brokers);
      setLogs(l.logs);
      if (!selectedId && b.brokers.length > 0) {
        setSelectedId(b.brokers[0].id);
      }
    } catch (err) {
      if (err instanceof Error && /auth|401/i.test(err.message)) {
        navigate('/control-center/login');
        return;
      }
      setFeedback(err instanceof Error ? err.message : 'Failed to load integration overview.');
    }
  }, [navigate, selectedId]);

  const loadSelected = useCallback(async (brokerId: string) => {
    if (!brokerId) return;
    try {
      const [s, c, cred] = await Promise.all([
        apiFetch<IntegrationStatus>(`/api/v1/admin/broker-integrations/${brokerId}/status`),
        apiFetch<{ capabilities: Record<string, boolean> }>(
          `/api/v1/admin/broker-integrations/${brokerId}/capabilities`
        ),
        apiFetch<{ credentials: CredentialMeta[] }>(
          `/api/v1/admin/broker-integrations/${brokerId}/credentials`
        ),
      ]);
      setStatus(s);
      setCapabilities(c.capabilities);
      setCredentials(cred.credentials);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load broker integration details.');
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (selectedId) {
      void loadSelected(selectedId);
    }
  }, [selectedId, loadSelected]);

  const handleAction = async (action: 'connect' | 'disconnect' | 'health-check') => {
    if (!selectedId) return;
    setFeedback(null);
    try {
      const res = await apiFetch<{ operation?: string; status?: string; safe_error_message?: string }>(
        `/api/v1/admin/broker-integrations/${selectedId}/${action}`,
        { method: 'POST', body: JSON.stringify({ environment }) }
      );
      setFeedback(
        res.safe_error_message ?? `${action} completed (${res.status ?? 'ok'}).`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : `${action} failed.`);
    } finally {
      await Promise.all([loadSelected(selectedId), loadOverview()]);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/broker-integrations/${selectedId}/credentials`, {
        method: 'PUT',
        body: JSON.stringify({
          environment,
          auth_method: authMethod,
          key_label: keyLabel || undefined,
          api_key: apiKey || undefined,
          api_secret: apiSecret || undefined,
          base_url: baseUrl || undefined,
        }),
      });
      setApiKey('');
      setApiSecret('');
      setFeedback(`Encrypted ${environment} credentials saved (raw secrets cleared from form).`);
      await loadSelected(selectedId);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-[#07070b] text-white px-6 py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <Link
              to="/control-center/brokers"
              className="inline-flex items-center gap-2 text-xs text-purple-300 hover:text-purple-200 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Broker Registry
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">
              Broker API Integration Framework
            </h1>
            <p className="text-sm text-white/60 mt-1">
              Adapter-based external broker connectivity, encrypted credential vault, health monitoring, and sanitized logs. Order execution is disabled by default.
            </p>
          </div>
          <button
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {feedback && (
          <div className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-sm text-purple-100">
            {feedback}
          </div>
        )}

        {/* Metrics Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs text-white/50">Registered Adapters</div>
            <div className="text-2xl font-semibold mt-1">{metrics?.registered_adapters.length ?? 0}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs text-white/50">Connected Brokers</div>
            <div className="text-2xl font-semibold mt-1 text-emerald-400">{metrics?.brokers.connected ?? 0}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs text-white/50">API Requests</div>
            <div className="text-2xl font-semibold mt-1">{metrics?.requests.total ?? 0}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-xs text-white/50">Order Execution</div>
            <div className="text-sm font-medium mt-2 text-amber-300">Disabled by default</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Broker Selector */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
            <h2 className="text-sm font-medium text-white/80 mb-3">Registered Brokers</h2>
            {brokers.length === 0 ? (
              <p className="text-xs text-white/50">
                No brokers registered yet. Add one in Broker Registry first.
              </p>
            ) : (
              brokers.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 border transition ${
                    selectedId === b.id
                      ? 'border-purple-500/60 bg-purple-500/15'
                      : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{b.display_name}</span>
                    <span className="text-[11px] font-mono text-white/50">{b.code}</span>
                  </div>
                  <div className="text-[11px] text-white/50 mt-1">
                    Status: {b.connection_status}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Connection & Capabilities */}
          <div className="lg:col-span-2 space-y-6">
            {status ? (
              <>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-medium flex items-center gap-2">
                        <Plug className="w-4 h-4 text-purple-400" />
                        {status.display_name} ({status.broker_code})
                      </h2>
                      <p className="text-xs text-white/50 mt-1">
                        Adapter: {status.adapter_registered ? 'Registered' : 'Not Registered'} · Status:{' '}
                        <span className="text-white/90">{status.connection_status}</span>
                        {status.circuit_open && (
                          <span className="ml-2 text-red-400 inline-flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5" /> Circuit Open
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={environment}
                        onChange={(e) => setEnvironment(e.target.value as 'sandbox' | 'production')}
                        className="rounded-lg bg-black/40 border border-white/15 px-2.5 py-1.5 text-xs"
                      >
                        <option value="sandbox">Sandbox</option>
                        <option value="production">Production</option>
                      </select>
                      <button
                        onClick={() => void handleAction('connect')}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium"
                      >
                        Connect
                      </button>
                      <button
                        onClick={() => void handleAction('health-check')}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs"
                      >
                        Health Check
                      </button>
                      <button
                        onClick={() => void handleAction('disconnect')}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                  {status.last_error_message && (
                    <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                      Latest error ({status.last_error_code ?? 'ERR'}): {status.last_error_message}
                    </div>
                  )}

                  {capabilities && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                      {Object.entries(capabilities).map(([key, enabled]) => (
                        <div
                          key={key}
                          className="rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs flex items-center justify-between"
                        >
                          <span className="text-white/70">{key.replace(/_/g, ' ')}</span>
                          <span className={enabled ? 'text-emerald-400' : 'text-white/40'}>
                            {enabled ? 'Supported' : 'Off'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Encrypted Credential Vault */}
                <form
                  onSubmit={handleSaveCredentials}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4"
                >
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-purple-400" />
                    Encrypted Credentials ({environment})
                  </h3>
                  {credentials.length > 0 && (
                    <div className="space-y-1.5">
                      {credentials.map((c) => (
                        <div
                          key={c.id}
                          className="text-xs flex flex-wrap items-center justify-between gap-2 bg-black/30 border border-white/10 rounded-lg px-3 py-2"
                        >
                          <span>
                            <strong className="uppercase">{c.environment}</strong> · {c.key_label} ({c.auth_method})
                          </span>
                          <span className="font-mono text-white/60">
                            {c.masked_preview} · v{c.version}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={keyLabel}
                      onChange={(e) => setKeyLabel(e.target.value)}
                      placeholder="Credential Label (optional)"
                      className="rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-xs"
                    />
                    <select
                      value={authMethod}
                      onChange={(e) => setAuthMethod(e.target.value)}
                      className="rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-xs"
                    >
                      <option value="api_key">API Key & Secret</option>
                      <option value="oauth2">OAuth 2.0</option>
                      <option value="signed_request">Signed Request</option>
                      <option value="session">Session Auth</option>
                    </select>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="API Key (stored encrypted, never shown)"
                      className="rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-xs"
                    />
                    <input
                      type="password"
                      value={apiSecret}
                      onChange={(e) => setApiSecret(e.target.value)}
                      placeholder="API Secret (stored encrypted, never shown)"
                      className="rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="Base URL (HTTPS required for production)"
                    className="w-full rounded-lg bg-black/40 border border-white/15 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium"
                  >
                    Encrypt & Save Credentials
                  </button>
                </form>
              </>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center text-sm text-white/50">
                Select a registered broker to inspect its integration state.
              </div>
            )}
          </div>
        </div>

        {/* Sanitized Request Logs */}
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <h3 className="text-sm font-medium flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-purple-400" />
            Recent Integration API Activity Logs
          </h3>
          {logs.length === 0 ? (
            <p className="text-xs text-white/50">No integration requests recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-white/50 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Operation</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Latency</th>
                    <th className="py-2">Error / Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-mono text-white/60">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </td>
                      <td className="py-2 pr-3">{log.operation}</td>
                      <td className="py-2 pr-3">{log.status}</td>
                      <td className="py-2 pr-3">{log.latency_ms}ms</td>
                      <td className="py-2 text-white/60">
                        {log.safe_error_message ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
