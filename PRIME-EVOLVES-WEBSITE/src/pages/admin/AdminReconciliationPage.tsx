import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileSpreadsheet, Play, RefreshCw, Scale } from 'lucide-react';
import { getStoredAdminToken } from '../../services/adminApi';

interface DashboardTotals {
  confirmed_deposits: string;
  pending_deposits: string;
  confirmed_withdrawals: string;
  pending_withdrawals: string;
  failed_transactions: number;
  reversed_transactions: number;
  wallet_credits: string;
  wallet_debits: string;
  net_wallet_movement: string;
  open_reconciliation_exceptions: number;
}

interface ReconRun {
  id: string;
  run_ref: string;
  provider: string;
  status: string;
  total_internal: number;
  total_provider: number;
  matched_count: number;
  exception_count: number;
  started_at: string;
}

interface ReconException {
  id: string;
  internal_ref: string | null;
  external_ref: string | null;
  category: string;
  status: string;
  mismatch_reason: string;
  assigned_to: string | null;
  created_at: string;
}

interface ExportJob {
  id: string;
  export_ref: string;
  report_type: string;
  format: string;
  status: string;
  row_count: number;
  created_at: string;
}

async function finFetch<T>(url: string, init?: RequestInit): Promise<T> {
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

export const AdminReconciliationPage: React.FC = () => {
  const navigate = useNavigate();
  const [totals, setTotals] = useState<DashboardTotals | null>(null);
  const [runs, setRuns] = useState<ReconRun[]>([]);
  const [exceptions, setExceptions] = useState<ReconException[]>([]);
  const [exportsList, setExportsList] = useState<ExportJob[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reportJson, setReportJson] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [dash, r, ex, exp] = await Promise.all([
        finFetch<{ totals: DashboardTotals }>('/api/v1/admin/finance/dashboard'),
        finFetch<{ runs: ReconRun[] }>('/api/v1/admin/finance/reconciliation/runs'),
        finFetch<{ exceptions: ReconException[] }>('/api/v1/admin/finance/reconciliation/exceptions'),
        finFetch<{ exports: ExportJob[] }>('/api/v1/admin/finance/exports'),
      ]);
      setTotals(dash.totals);
      setRuns(r.runs);
      setExceptions(ex.exceptions);
      setExportsList(exp.exports);
    } catch (err) {
      if (err instanceof Error && /auth|401/i.test(err.message)) {
        navigate('/control-center/login');
        return;
      }
      setFeedback(err instanceof Error ? err.message : 'Failed to load reconciliation data.');
    }
  }, [navigate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRunRecon = async () => {
    setFeedback(null);
    try {
      const res = await finFetch<{ run: ReconRun }>('/api/v1/admin/finance/reconciliation/run', {
        method: 'POST',
        body: JSON.stringify({ provider: 'all', provider_records: [] }),
      });
      setFeedback(
        `Reconciliation run ${res.run.run_ref} completed: ${res.run.matched_count} matched, ${res.run.exception_count} exceptions.`
      );
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Reconciliation run failed.');
    }
  };

  const handleResolve = async (id: string) => {
    setFeedback(null);
    try {
      await finFetch(`/api/v1/admin/finance/reconciliation/exceptions/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ resolution_reason: 'Verified manually by finance admin.' }),
      });
      setFeedback('Exception marked as Resolved (no wallet balance altered automatically).');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Resolve failed.');
    }
  };

  const handleViewReport = async (type: 'deposits' | 'withdrawals' | 'wallet-ledger' | 'providers' | 'exceptions') => {
    try {
      const data = await finFetch<Record<string, unknown>>(`/api/v1/admin/finance/reports/${type}`);
      setReportJson(JSON.stringify(data, null, 2));
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load report.');
    }
  };

  const handleExportCsv = async (reportType: 'deposits' | 'withdrawals' | 'wallet_ledger' | 'exceptions') => {
    try {
      await finFetch('/api/v1/admin/finance/exports', {
        method: 'POST',
        body: JSON.stringify({ report_type: reportType, format: 'csv' }),
      });
      setFeedback(`CSV export job created for ${reportType}.`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#07070b] text-white px-6 py-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <Link
              to="/control-center/finance"
              className="inline-flex items-center gap-2 text-xs text-purple-300 hover:text-purple-200 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Finance Management
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
              <Scale className="w-5 h-5 text-purple-400" />
              Transaction Reconciliation & Financial Reports
            </h1>
            <p className="text-xs text-white/55 mt-1">
              Deposit volume and wallet movements are custody flows — not company revenue or profit. Mismatches never auto-modify balances.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void handleRunRecon()}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium"
            >
              <Play className="w-3.5 h-3.5" /> Run Reconciliation
            </button>
            <button
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-sm text-purple-100">
            {feedback}
          </div>
        )}

        {totals && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-xs text-white/50">Confirmed Deposits</div>
              <div className="text-xl font-semibold mt-1">${totals.confirmed_deposits}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-xs text-white/50">Confirmed Withdrawals</div>
              <div className="text-xl font-semibold mt-1">${totals.confirmed_withdrawals}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-xs text-white/50">Wallet Credits</div>
              <div className="text-xl font-semibold mt-1 text-emerald-400">${totals.wallet_credits}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-xs text-white/50">Wallet Debits</div>
              <div className="text-xl font-semibold mt-1">${totals.wallet_debits}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-xs text-white/50">Open Exceptions</div>
              <div className="text-xl font-semibold mt-1 text-amber-300">
                {totals.open_reconciliation_exceptions}
              </div>
            </div>
          </div>
        )}

        {/* Reports & Exports */}
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-purple-400" />
              Financial Reports & CSV Exports
            </h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => void handleViewReport('deposits')} className="px-2.5 py-1 rounded bg-white/10 text-xs">
                Deposit Report
              </button>
              <button onClick={() => void handleViewReport('withdrawals')} className="px-2.5 py-1 rounded bg-white/10 text-xs">
                Withdrawal Report
              </button>
              <button onClick={() => void handleViewReport('wallet-ledger')} className="px-2.5 py-1 rounded bg-white/10 text-xs">
                Wallet Ledger Report
              </button>
              <button onClick={() => void handleViewReport('exceptions')} className="px-2.5 py-1 rounded bg-white/10 text-xs">
                Exception Report
              </button>
              <button
                onClick={() => void handleExportCsv('deposits')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-purple-600/80 text-xs"
              >
                <Download className="w-3 h-3" /> Export Deposits CSV
              </button>
            </div>
          </div>
          {reportJson && (
            <pre className="text-[11px] bg-black/50 border border-white/10 rounded-lg p-3 overflow-x-auto text-purple-100">
              {reportJson}
            </pre>
          )}
        </div>

        {/* Reconciliation Exceptions */}
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-sm font-medium mb-3">Reconciliation Exceptions</h2>
          {exceptions.length === 0 ? (
            <p className="text-xs text-white/50">No reconciliation exceptions recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-white/50 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-3">Internal Ref</th>
                    <th className="py-2 pr-3">External Ref</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Reason</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {exceptions.map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-2 pr-3 font-mono">{ex.internal_ref ?? '—'}</td>
                      <td className="py-2 pr-3 font-mono">{ex.external_ref ?? '—'}</td>
                      <td className="py-2 pr-3">{ex.category}</td>
                      <td className="py-2 pr-3">{ex.status}</td>
                      <td className="py-2 pr-3 text-white/70">{ex.mismatch_reason}</td>
                      <td className="py-2">
                        {ex.status !== 'Resolved' ? (
                          <button
                            onClick={() => void handleResolve(ex.id)}
                            className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px]"
                          >
                            Resolve
                          </button>
                        ) : (
                          <span className="text-emerald-400">Resolved</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Runs & Exports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="text-sm font-medium mb-3">Recent Reconciliation Runs</h3>
            {runs.length === 0 ? (
              <p className="text-xs text-white/50">No runs yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {runs.map((r) => (
                  <div key={r.id} className="flex justify-between bg-black/30 rounded px-3 py-2 border border-white/5">
                    <span className="font-mono">{r.run_ref}</span>
                    <span>
                      {r.matched_count} matched · {r.exception_count} exceptions ({r.status})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="text-sm font-medium mb-3">Export History</h3>
            {exportsList.length === 0 ? (
              <p className="text-xs text-white/50">No exports generated yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {exportsList.map((e) => (
                  <div key={e.id} className="flex justify-between bg-black/30 rounded px-3 py-2 border border-white/5">
                    <span className="font-mono">{e.export_ref} ({e.report_type}.{e.format})</span>
                    <span>{e.row_count} rows · {e.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
