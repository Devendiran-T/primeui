import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { financeApi } from '../../services/financeApi';

type FinTab = 'overview' | 'wallets' | 'deposits' | 'withdrawals' | 'transactions' | 'reconciliation';

export const AdminFinancePage: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<FinTab>('overview');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof financeApi.getOverview>> | null>(null);
  const [wallets, setWallets] = useState<Awaited<ReturnType<typeof financeApi.listWallets>>['wallets']>([]);
  const [deposits, setDeposits] = useState<Awaited<ReturnType<typeof financeApi.listDeposits>>['deposits']>([]);
  const [withdrawals, setWithdrawals] = useState<Awaited<ReturnType<typeof financeApi.listWithdrawals>>['withdrawals']>([]);
  const [transactions, setTransactions] = useState<Awaited<ReturnType<typeof financeApi.listTransactions>>['transactions']>([]);
  const [recon, setRecon] = useState<Awaited<ReturnType<typeof financeApi.getReconciliation>> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [rejectModal, setRejectModal] = useState<{ kind: 'deposit' | 'withdrawal'; id: string } | null>(null);
  const [reason, setReason] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [ov, w, d, wd, tx, rc] = await Promise.all([
        financeApi.getOverview(),
        financeApi.listWallets(),
        financeApi.listDeposits(),
        financeApi.listWithdrawals(),
        financeApi.listTransactions(),
        financeApi.getReconciliation(),
      ]);
      setOverview(ov);
      setWallets(w.wallets);
      setDeposits(d.deposits);
      setWithdrawals(wd.withdrawals);
      setTransactions(tx.transactions);
      setRecon(rc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load financial data.');
      if (err instanceof Error && err.message.includes('authentication')) {
        navigate('/control-center/login');
      }
    }
  }, [navigate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleConfirmReject = async () => {
    if (!rejectModal || reason.trim().length < 3) return;
    if (rejectModal.kind === 'deposit') {
      await financeApi.rejectDeposit(rejectModal.id, reason.trim());
    } else {
      await financeApi.rejectWithdrawal(rejectModal.id, reason.trim());
    }
    setRejectModal(null);
    setReason('');
    await loadAll();
  };

  return (
    <div className="min-h-screen w-full bg-[#03020A] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-[1360px] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/control-center/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-[#D79EFF] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Control Center</span>
            </Link>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-wider text-white uppercase">
              Admin Wallet &amp; Financial Management
            </h1>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'Financial Overview'],
              ['wallets', 'Wallet Management'],
              ['deposits', 'Deposits'],
              ['withdrawals', 'Withdrawals'],
              ['transactions', 'Transactions'],
              ['reconciliation', 'Reconciliation'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                tab === id
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                  : 'border-white/10 bg-[#0D061B] text-[#C9B8E8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && overview && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Wallet Liability', value: `$${overview.total_wallet_liability}` },
              { label: 'Total Approved Deposits', value: `$${overview.total_deposits}` },
              { label: 'Total Completed Withdrawals', value: `$${overview.total_withdrawals}` },
              { label: 'Pending Deposits', value: overview.pending_deposits },
              { label: 'Pending Withdrawals', value: overview.pending_withdrawals },
              { label: 'Completed Ledger Entries', value: overview.completed_transactions },
              { label: 'Failed Transactions', value: overview.failed_transactions },
              { label: 'Rejected Requests', value: overview.rejected_requests },
            ].map((s) => (
              <div key={s.label} className="feature-card-surface rounded-2xl p-4">
                <p className="text-[10px] text-[#A996CC] uppercase">{s.label}</p>
                <p className="font-display mt-2 text-xl font-bold text-white">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'wallets' && (
          <div className="feature-card-surface overflow-x-auto rounded-2xl p-5">
            {wallets.length === 0 ? (
              <p className="text-xs text-[#A996CC]">No wallets recorded yet.</p>
            ) : (
              <table className="w-full min-w-[650px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-[#A996CC] uppercase">
                    <th className="py-2 pr-3">User ID</th>
                    <th className="py-2 pr-3">Currency</th>
                    <th className="py-2 pr-3">Available</th>
                    <th className="py-2 pr-3">Reserved</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {wallets.map((w) => (
                    <tr key={w.id}>
                      <td className="py-2.5 pr-3 font-mono">{w.user_id}</td>
                      <td className="py-2.5 pr-3">{w.currency}</td>
                      <td className="py-2.5 pr-3 text-emerald-300">{w.available_balance}</td>
                      <td className="py-2.5 pr-3 text-amber-300">{w.reserved_balance}</td>
                      <td className="py-2.5">{w.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'deposits' && (
          <div className="feature-card-surface space-y-2.5 rounded-2xl p-5 text-xs">
            {deposits.length === 0 ? (
              <p className="text-[#A996CC]">No deposit requests.</p>
            ) : (
              deposits.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3.5"
                >
                  <div>
                    <p className="font-bold text-white">
                      {d.reference} · {d.amount} {d.currency}
                    </p>
                    <p className="text-[#A996CC]">
                      User: {d.user_id} · {d.payment_method} · {d.status}
                    </p>
                  </div>
                  {d.status === 'Pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await financeApi.approveDeposit(d.id);
                          await loadAll();
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModal({ kind: 'deposit', id: d.id })}
                        className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'withdrawals' && (
          <div className="feature-card-surface space-y-2.5 rounded-2xl p-5 text-xs">
            {withdrawals.length === 0 ? (
              <p className="text-[#A996CC]">No withdrawal requests.</p>
            ) : (
              withdrawals.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3.5"
                >
                  <div>
                    <p className="font-bold text-white">
                      {w.reference} · {w.amount} {w.currency}
                    </p>
                    <p className="text-[#A996CC]">
                      User: {w.user_id} · Dest: {w.destination_masked} · {w.status}
                    </p>
                  </div>
                  {w.status === 'Pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await financeApi.approveWithdrawal(w.id);
                          await loadAll();
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                      >
                        Approve &amp; Settle
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModal({ kind: 'withdrawal', id: w.id })}
                        className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white"
                      >
                        Reject &amp; Release
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'transactions' && (
          <div className="feature-card-surface space-y-2 rounded-2xl p-5 text-xs">
            {transactions.length === 0 ? (
              <p className="text-[#A996CC]">No ledger entries recorded.</p>
            ) : (
              transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3"
                >
                  <div>
                    <span className="font-bold text-[#D79EFF]">{t.category}</span> ·{' '}
                    <span className="text-white">{t.reference}</span>
                    <p className="text-[#A996CC]">{t.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">
                      {t.direction} {t.amount} {t.currency}
                    </p>
                    <p className="text-[10px] text-[#A996CC]">
                      {t.balance_before} → {t.balance_after}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'reconciliation' && recon && (
          <div className="feature-card-surface rounded-2xl p-6 text-xs">
            <div className="flex items-center gap-2">
              {recon.discrepancy_count === 0 ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-rose-400" />
              )}
              <p className="font-display text-sm font-bold text-white uppercase">
                Checked {recon.checked_wallets} wallets · {recon.discrepancy_count} discrepancies
              </p>
            </div>
          </div>
        )}
      </div>

      {rejectModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="feature-card-surface w-full max-w-md space-y-4 rounded-2xl p-6">
            <h2 className="font-display text-sm font-bold text-white uppercase">
              Reject {rejectModal.kind}
            </h2>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter mandatory rejection reason..."
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="rounded-full border border-white/15 px-4 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReject()}
                className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white uppercase"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
