export interface SecurityOverviewData {
  account_status: string;
  email_verified: boolean;
  phone_verified: boolean;
  two_factor_enabled: boolean;
  two_factor_method: 'totp' | 'email';
  active_session_count: number;
  last_login_at: string | null;
  password_updated_at: string | null;
  recent_activity: SecurityActivityItem[];
}

export interface ActiveSessionItem {
  id: string;
  user_id: string;
  device_type: string;
  browser: string;
  os: string;
  created_at: string;
  last_active_at: string;
  expires_at: string;
  revoked_at: string | null;
  is_current?: boolean;
}

export interface SecurityActivityItem {
  id: string;
  user_id: string;
  event_type: string;
  device_info: string | null;
  result: 'success' | 'failed' | 'info';
  details: string | null;
  created_at: string;
}

export interface TwoFactorStatusData {
  enabled: boolean;
  method: 'totp' | 'email';
  recovery_codes_remaining: number;
  updated_at: string | null;
}

const DEFAULT_USER_ID = 'default-terminal-user';

async function fetchJson<T>(url: string, init?: RequestInit, userId = DEFAULT_USER_ID): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': userId,
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof body?.error === 'string'
        ? body.error
        : `Request failed with status ${res.status}`
    );
  }
  return body as T;
}

export const securityApi = {
  getOverview: () => fetchJson<SecurityOverviewData>('/api/v1/security/overview'),
  getSessions: () => fetchJson<{ sessions: ActiveSessionItem[] }>('/api/v1/security/sessions'),
  revokeSession: (sessionId: string) =>
    fetchJson<{ revoked: boolean }>(`/api/v1/security/sessions/${sessionId}`, {
      method: 'DELETE',
    }),
  revokeOtherSessions: () =>
    fetchJson<{ revokedCount: number }>('/api/v1/security/sessions/revoke-others', {
      method: 'POST',
    }),
  getLoginActivity: () =>
    fetchJson<{ activity: SecurityActivityItem[] }>('/api/v1/security/login-activity'),
  changePassword: (payload: { newPassword: string; confirmPassword: string }) =>
    fetchJson<{ message: string; password_updated_at: string }>(
      '/api/v1/security/change-password',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  get2faStatus: () => fetchJson<TwoFactorStatusData>('/api/v1/security/2fa/status'),
  setup2fa: (method: 'totp' | 'email' = 'totp') =>
    fetchJson<{ setupKey: string; method: 'totp' | 'email' }>(
      '/api/v1/security/2fa/setup',
      { method: 'POST', body: JSON.stringify({ method }) }
    ),
  verify2faSetup: (code: string) =>
    fetchJson<{ ok: boolean; recoveryCodes?: string[] }>(
      '/api/v1/security/2fa/verify-setup',
      { method: 'POST', body: JSON.stringify({ code }) }
    ),
  disable2fa: () =>
    fetchJson<{ enabled: boolean }>('/api/v1/security/2fa/disable', { method: 'POST' }),
  regenerateRecoveryCodes: () =>
    fetchJson<{ recoveryCodes: string[] }>(
      '/api/v1/security/2fa/recovery-codes/regenerate',
      { method: 'POST' }
    ),
};
