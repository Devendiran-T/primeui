import type {
  AccountActivityItem,
  NotificationItem,
  UserPreferences,
  UserProfileData,
} from '../types/dashboard';

const PREFS_KEY = 'prime_evolves_ui_preferences';

export const DEFAULT_PREFERENCES: UserPreferences = {
  appearance: 'dark',
  language: 'English',
  emailNotifications: true,
  platformNotifications: true,
  density: 'comfortable',
};

export function loadUiPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveUiPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

async function safeGet<T>(url: string): Promise<{ ok: boolean; data: T | null; error?: string }> {
  try {
    const res = await fetch(url, { headers: { 'Content-Type': 'application/json' } });
    if (!res.ok) {
      return { ok: false, data: null, error: `Endpoint returned status ${res.status}` };
    }
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, data: null, error: 'Account service unavailable.' };
  }
}

export const dashboardApi = {
  getProfile: () => safeGet<UserProfileData>('/api/v1/account/profile'),
  getActivity: () => safeGet<{ items: AccountActivityItem[] }>('/api/v1/account/activity'),
  getNotifications: () =>
    safeGet<{ items: NotificationItem[] }>('/api/v1/account/notifications'),
  async updateProfile(payload: {
    fullName: string;
    phone: string;
    country: string;
  }): Promise<{ ok: boolean; message: string }> {
    try {
      const res = await fetch('/api/v1/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        return { ok: false, message: `Profile update failed (HTTP ${res.status}).` };
      }
      return { ok: true, message: 'Profile changes saved.' };
    } catch {
      return { ok: false, message: 'Account service unavailable.' };
    }
  },
  async logout(): Promise<void> {
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => {});
  },
};
