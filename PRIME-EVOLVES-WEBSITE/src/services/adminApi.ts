const TOKEN_KEY = 'prime_evolves_admin_session';

export interface AdminUser {
  id: string;
  email: string;
  role: 'Super Admin' | 'Admin' | 'Support Admin' | 'Finance Admin';
  is_active: boolean;
  is_initial_super_admin: boolean;
  created_at: string;
  updated_at: string;
}

export function getStoredAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function fetchAdmin<T>(url: string, init?: RequestInit): Promise<T> {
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

export const adminApi = {
  async login(email: string, password: string) {
    const data = await fetchAdmin<{ token: string; admin: AdminUser }>(
      '/api/v1/admin/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) }
    );
    setStoredAdminToken(data.token);
    return data.admin;
  },

  async logout() {
    await fetchAdmin('/api/v1/admin/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredAdminToken(null);
  },

  me: () => fetchAdmin<{ admin: AdminUser }>('/api/v1/admin/auth/me'),

  getOverview: () =>
    fetchAdmin<{
      total_users: number;
      active_users: number;
      suspended_users: number;
      pending_verifications: number;
      open_support_tickets: number;
      recent_admin_activity: Array<{
        id: string;
        admin_id: string | null;
        action_type: string;
        target_ref: string | null;
        result: string;
        created_at: string;
      }>;
    }>('/api/v1/admin/dashboard/overview'),

  listUsers: (params?: { q?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.status) qs.set('status', params.status);
    return fetchAdmin<{
      total: number;
      users: Array<{
        user_id: string;
        full_name: string;
        email: string | null;
        phone: string | null;
        account_status: string;
        email_verified: boolean;
        phone_verified: boolean;
        created_at: string;
      }>;
    }>(`/api/v1/admin/users${qs.toString() ? `?${qs.toString()}` : ''}`);
  },

  updateUserStatus: (userId: string, status: 'Active' | 'Suspended' | 'Restricted', reason: string) =>
    fetchAdmin(`/api/v1/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),

  listVerifications: () =>
    fetchAdmin<{
      verifications: Array<{
        user_id: string;
        full_name: string;
        email: string | null;
        status: string;
        notes: string | null;
        updated_at: string;
      }>;
    }>('/api/v1/admin/verifications'),

  reviewVerification: (userId: string, status: string, notes: string) =>
    fetchAdmin(`/api/v1/admin/verifications/${encodeURIComponent(userId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, notes }),
    }),

  listAdministrators: () =>
    fetchAdmin<{ administrators: AdminUser[] }>('/api/v1/admin/administrators'),

  inviteAdministrator: (email: string, role: AdminUser['role']) =>
    fetchAdmin('/api/v1/admin/administrators/invite', {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    }),

  getAuditLogs: () =>
    fetchAdmin<{
      logs: Array<{
        id: string;
        admin_id: string | null;
        action_type: string;
        target_ref: string | null;
        metadata_json: string | null;
        result: string;
        created_at: string;
      }>;
    }>('/api/v1/admin/audit-logs'),
};
