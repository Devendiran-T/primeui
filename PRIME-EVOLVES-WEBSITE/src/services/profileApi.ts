export interface ProfileData {
  user_id: string;
  full_name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  country: string;
  avatar_url: string | null;
  account_status: string;
  email_verified: boolean;
  phone_verified: boolean;
  last_login_at: string | null;
  password_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfilePreferences {
  user_id: string;
  language: string;
  timezone: string;
  email_notifications: boolean;
  platform_notifications: boolean;
  security_notifications: boolean;
  updated_at: string;
}

export interface ProfileVerification {
  status: 'Not Started' | 'Pending' | 'Verified' | 'Rejected' | 'Requires Action';
  notes: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  email_provider_configured: boolean;
  sms_provider_configured: boolean;
  updated_at: string;
}

async function fetchJson<T>(url: string, init?: RequestInit, userId?: string): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(userId ? { 'x-user-id': userId } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      typeof body?.error === 'string'
        ? body.error
        : `Request failed with status ${res.status}`
    ) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return body as T;
}

export const profileApi = {
  getProfile: (userId?: string) =>
    fetchJson<{
      profile: ProfileData;
      preferences: ProfilePreferences;
      verification: ProfileVerification;
    }>('/api/v1/profile', undefined, userId),

  updateProfile: (
    payload: { full_name?: string; username?: string; phone?: string; country?: string },
    userId?: string
  ) =>
    fetchJson<{ profile: ProfileData }>(
      '/api/v1/profile',
      { method: 'PUT', body: JSON.stringify(payload) },
      userId
    ),

  uploadAvatar: (
    payload: { fileName: string; mimeType: string; base64Content: string },
    userId?: string
  ) =>
    fetchJson<{ profile: ProfileData }>(
      '/api/v1/profile/avatar',
      { method: 'POST', body: JSON.stringify(payload) },
      userId
    ),

  resendEmailVerification: (userId?: string) =>
    fetchJson<{ message: string; expiresAt?: string }>(
      '/api/v1/profile/email/resend-verification',
      { method: 'POST' },
      userId
    ),

  requestPhoneOtp: (phone: string, userId?: string) =>
    fetchJson<{ message: string; expiresAt?: string }>(
      '/api/v1/profile/phone/request-otp',
      { method: 'POST', body: JSON.stringify({ phone }) },
      userId
    ),

  verifyPhoneOtp: (otp: string, userId?: string) =>
    fetchJson<{ verified: boolean; message: string }>(
      '/api/v1/profile/phone/verify-otp',
      { method: 'POST', body: JSON.stringify({ otp }) },
      userId
    ),

  updatePreferences: (
    payload: Partial<{
      language: string;
      timezone: string;
      email_notifications: boolean;
      platform_notifications: boolean;
      security_notifications: boolean;
    }>,
    userId?: string
  ) =>
    fetchJson<{ preferences: ProfilePreferences }>(
      '/api/v1/profile/preferences',
      { method: 'PUT', body: JSON.stringify(payload) },
      userId
    ),

  changePassword: (
    payload: { newPassword: string; confirmPassword: string },
    userId?: string
  ) =>
    fetchJson<{ message: string; password_updated_at: string }>(
      '/api/v1/profile/change-password',
      { method: 'POST', body: JSON.stringify(payload) },
      userId
    ),
};
