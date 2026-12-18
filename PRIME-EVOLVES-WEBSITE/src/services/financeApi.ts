import { getStoredAdminToken } from './adminApi';

async function fetchFinance<T>(url: string, init?: RequestInit): Promise<T> {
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

export const financeApi = {
  getOverview: () =>
    fetchFinance<{
      currency: string;
      total_wallet_liability: string;
      total_deposits: string;
      total_withdrawals: string;
      pending_deposits: number;
      pending_withdrawals: number;
      completed_transactions: number;
      failed_transactions: number;
      rejected_requests: number;
    }>('/api/v1/admin/finance/overview'),

  listWallets: () =>
    fetchFinance<{
      wallets: Array<{
        id: string;
        user_id: string;
        currency: string;
        available_balance: string;
        reserved_balance: string;
        status: string;
        updated_at: string;
      }>;
    }>('/api/v1/admin/finance/wallets'),

  listDeposits: () =>
    fetchFinance<{
      deposits: Array<{
        id: string;
        reference: string;
        user_id: string;
        amount: string;
        currency: string;
        payment_method: string;
        status: string;
        created_at: string;
      }>;
    }>('/api/v1/admin/finance/deposits'),

  approveDeposit: (id: string) =>
    fetchFinance(`/api/v1/admin/finance/deposits/${id}/approve`, { method: 'POST' }),

  rejectDeposit: (id: string, reason: string) =>
    fetchFinance(`/api/v1/admin/finance/deposits/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  listWithdrawals: () =>
    fetchFinance<{
      withdrawals: Array<{
        id: string;
        reference: string;
        user_id: string;
        amount: string;
        currency: string;
        destination_masked: string;
        status: string;
        created_at: string;
      }>;
    }>('/api/v1/admin/finance/withdrawals'),

  approveWithdrawal: (id: string) =>
    fetchFinance(`/api/v1/admin/finance/withdrawals/${id}/approve`, { method: 'POST' }),

  rejectWithdrawal: (id: string, reason: string) =>
    fetchFinance(`/api/v1/admin/finance/withdrawals/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  listTransactions: () =>
    fetchFinance<{
      transactions: Array<{
        id: string;
        reference: string;
        wallet_id: string;
        category: string;
        direction: string;
        amount: string;
        currency: string;
        balance_before: string;
        balance_after: string;
        description: string;
        created_at: string;
      }>;
    }>('/api/v1/admin/finance/transactions'),

  getReconciliation: () =>
    fetchFinance<{
      checked_wallets: number;
      discrepancy_count: number;
      discrepancies: Array<{
        wallet_id: string;
        user_id: string;
        currency: string;
        difference_cents: number;
      }>;
      checked_at: string;
    }>('/api/v1/admin/finance/reconciliation'),
};
