import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, Plus, Wifi } from 'lucide-react';
import { getStoredAdminToken } from '../../services/adminApi';

interface BrokerItem {
  id: string;
  code: string;
  display_name: string;
  description: string;
  website_url: string | null;
  integration_type: string;
  regions: string;
  currencies: string;
  status: string;
  connection_status: string;
  updated_at: string;
}

async function fetchBroker<T>(url: string, init?: RequestInit): Promise<T> {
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
    throw new Error(typeof body?.error === 'string' ? body.error : `HTTP ${res.status}`);
  }
  return body as T;
}

export const AdminBrokersPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    disabled: 0,
    pending: 0,
    archived: 0,
    failed_checks: 0,
  });
  const [brokers, setBrokers] = useState<BrokerItem[]>([]);
  const [selected, setSelected] = useState<BrokerItem | null>(null);
  const [capabilities, setCapabilities] = useState<Array<{ capability: string; status: string }>>([]);
  const [logs, setLogs] = useState<Array<{ id: string; event_type: string; details: string; created_at: string }>>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Registration form
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [integrationType, setIntegrationType] = useState('REST API');
  const [currencies, setCurrencies] = useState('USD');

  const loadBrokers = useCallback(async () => {
    try {
      const res = await fetchBroker<{ summary: typeof summary; brokers: BrokerItem[] }>(
        '/api/v1/admin/brokers'
      );
      setSummary(res.summary);
      setBrokers(res.brokers);
    } catch (err) {
      if (err instanceof Error && err.message.includes('authentication')) {
        navigate('/control-center/login');
      }
    }
  }, [navigate]);

  useEffect(() => {
    void loadBrokers();
  }, [loadBrokers]);

  const openBroker = async (b: BrokerItem) => {
    setSelected(b);
    const [capRes, logRes] = await Promise.all([
      fetchBroker<{ capabilities: typeof capabilities }>(`/api/v1/admin/brokers/${b.id}/capabilities`),
      fetchBroker<{ logs: typeof logs }>(`/api/v1/admin/brokers/${b.id}/logs`),
    ]);
    setCapabilities(capRes.capabilities);
    setLogs(logRes.logs);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !displayName.trim()) return;
    setFeedback(null);
    try {
      await fetchBroker('/api/v1/admin/brokers', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim(),
          display_name: displayName.trim(),
          integration_type: integrationType,
          currencies: currencies.trim(),
        }),
      });
      setCode('');
      setDisplayName('');
      setFeedback('Broker configuration registered.');
      await loadBrokers();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleStatus = async (brokerId: string, action: 'enable' | 'disable' | 'archive') => {
    await fetchBroker(`/api/v1/admin/brokers/${brokerId}/${action}`, { method: 'POST' });
    setFeedback(`Broker ${action}d.`);
    await loadBrokers();
  };

  const handleTestConnection = async (brokerId: string) => {
    const res = await fetchBroker<{ connection_status: string }>(
      `/api/v1/admin/brokers/${brokerId}/connection-test`,
      { method: 'POST' }
    );
    setFeedback(`Connection test result: ${res.connection_status}`);
    await loadBrokers();
    if (selected) await openBroker(selected);
  };

  return (
    <div className="min-h-screen w-full bg-[#03020A] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-[1360px] space-y-6">
        <div>
          <Link
            to="/control-center/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[#D79EFF] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Control Center</span>
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-wider text-white uppercase">
            Broker Management System
          </h1>
          <p className="mt-1 text-xs text-[#A996CC]">
            Broker configuration registry only · External API connectivity is scheduled for PRD 18.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {[
            { label: 'Total Brokers', value: summary.total },
            { label: 'Active', value: summary.active },
            { label: 'Disabled', value: summary.disabled },
            { label: 'Pending', value: summary.pending },
            { label: 'Archived', value: summary.archived },
            { label: 'Failed Checks', value: summary.failed_checks },
          ].map((s) => (
            <div key={s.label} className="feature-card-surface rounded-2xl p-4">
              <p className="text-[10px] text-[#A996CC] uppercase">{s.label}</p>
              <p className="font-display mt-2 text-2xl font-bold text-white">{s.value}</p>
            </div>
          ))}
        </div>

        {feedback && (
          <div className="rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-4 py-2.5 text-xs text-white">
            {feedback}
          </div>
        )}

        <form onSubmit={handleRegister} className="feature-card-surface grid grid-cols-1 gap-3 rounded-2xl p-5 sm:grid-cols-5">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Broker code (e.g. BRK01)"
            className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Broker display name"
            className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          />
          <select
            value={integrationType}
            onChange={(e) => setIntegrationType(e.target.value)}
            className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          >
            <option value="REST API">REST API</option>
            <option value="WebSocket">WebSocket</option>
            <option value="FIX protocol">FIX protocol</option>
            <option value="Other">Other</option>
          </select>
          <input
            type="text"
            value={currencies}
            onChange={(e) => setCurrencies(e.target.value)}
            placeholder="Currencies (USD, EUR)"
            className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white uppercase"
          >
            <Plus className="h-3.5 w-3.5" />
            Register
          </button>
        </form>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="feature-card-surface space-y-2 rounded-2xl p-5 lg:col-span-5">
            <h2 className="font-display text-xs font-bold text-white uppercase">
              Registered Brokers ({brokers.length})
            </h2>
            {brokers.length === 0 ? (
              <p className="text-xs text-[#A996CC]">No broker configurations registered yet.</p>
            ) : (
              brokers.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => void openBroker(b)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs ${
                    selected?.id === b.id
                      ? 'border-[#B44CFF] bg-[#8B20FF]/25'
                      : 'border-white/10 bg-[#080412]/80'
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="font-bold text-white">
                      {b.display_name} ({b.code})
                    </span>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px]">{b.status}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#A996CC]">
                    {b.integration_type} · Connection: {b.connection_status}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="feature-card-surface space-y-4 rounded-2xl p-5 lg:col-span-7">
            {selected ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      {selected.display_name} ({selected.code})
                    </h2>
                    <p className="text-xs text-[#A996CC]">
                      Connection: {selected.connection_status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTestConnection(selected.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#8B20FF] px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      <Wifi className="h-3 w-3" />
                      Test Connection
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStatus(selected.id, 'enable')}
                      className="rounded-lg bg-emerald-600/30 px-2.5 py-1 text-[11px] text-emerald-200"
                    >
                      Enable
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStatus(selected.id, 'disable')}
                      className="rounded-lg bg-amber-600/30 px-2.5 py-1 text-[11px] text-amber-200"
                    >
                      Disable
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleStatus(selected.id, 'archive')}
                      className="rounded-lg bg-rose-600/30 px-2.5 py-1 text-[11px] text-rose-200"
                    >
                      Archive
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#D79EFF] uppercase">
                    Capability Registry
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    {capabilities.map((c) => (
                      <div key={c.capability} className="flex justify-between rounded-lg bg-white/5 px-3 py-2">
                        <span>{c.capability}</span>
                        <span className="font-semibold text-[#D79EFF]">{c.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#D79EFF] uppercase">
                    <Activity className="h-3.5 w-3.5" />
                    Activity Logs
                  </h3>
                  <div className="mt-2 space-y-1.5 text-[11px]">
                    {logs.map((l) => (
                      <div key={l.id} className="flex justify-between rounded-lg bg-[#080412]/80 px-3 py-2">
                        <span className="text-white">{l.event_type}: {l.details}</span>
                        <span className="text-[#A996CC]">{new Date(l.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="py-12 text-center text-xs text-[#A996CC]">
                Select a broker to view capabilities, connection checks, and activity logs.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
