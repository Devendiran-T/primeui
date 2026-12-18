export interface AppNotification {
  id: string;
  user_id: string;
  role: 'user' | 'admin';
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferencesData {
  user_id: string;
  account_enabled: boolean;
  security_enabled: boolean;
  support_enabled: boolean;
  announcements_enabled: boolean;
  in_app_enabled: boolean;
  email_enabled: boolean;
  email_provider_configured: boolean;
  updated_at: string;
}

export interface SystemAnnouncement {
  id: string;
  title: string;
  content: string;
  status: 'draft' | 'published' | 'expired';
  target_role: 'all' | 'user' | 'admin';
  published_at: string | null;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  is_read?: boolean;
}

const DEFAULT_USER_ID = 'default-terminal-user';

async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  userId = DEFAULT_USER_ID
): Promise<T> {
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

export const notificationApi = {
  getNotifications: (params?: { category?: string; unread?: boolean; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params?.unread) qs.set('unread', 'true');
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.offset) qs.set('offset', String(params.offset));
    return fetchJson<{ items: AppNotification[]; total: number; unreadCount: number }>(
      `/api/v1/notifications${qs.toString() ? `?${qs.toString()}` : ''}`
    );
  },

  getUnreadCount: () =>
    fetchJson<{ unreadCount: number }>('/api/v1/notifications/unread-count'),

  markRead: (id: string) =>
    fetchJson<{ notification: AppNotification; unreadCount: number }>(
      `/api/v1/notifications/${id}/read`,
      { method: 'PATCH' }
    ),

  markAllRead: () =>
    fetchJson<{ updated: number; unreadCount: number }>(
      '/api/v1/notifications/read-all',
      { method: 'PATCH' }
    ),

  deleteNotification: (id: string) =>
    fetchJson<{ deleted: boolean; unreadCount: number }>(
      `/api/v1/notifications/${id}`,
      { method: 'DELETE' }
    ),

  getPreferences: () =>
    fetchJson<{ preferences: NotificationPreferencesData }>('/api/v1/notifications/preferences'),

  updatePreferences: (updates: Partial<NotificationPreferencesData>) =>
    fetchJson<{ preferences: NotificationPreferencesData }>(
      '/api/v1/notifications/preferences',
      { method: 'PUT', body: JSON.stringify(updates) }
    ),

  getAnnouncements: () =>
    fetchJson<{ announcements: SystemAnnouncement[] }>('/api/v1/announcements'),

  // Admin
  adminGetAnnouncements: () =>
    fetchJson<{
      announcements: SystemAnnouncement[];
      deliveryStats: Array<{ channel: string; status: string; count: number }>;
    }>('/api/v1/admin/announcements', {
      headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
    }),

  adminCreateAnnouncement: (payload: { title: string; content: string; target_role?: 'all' | 'user' | 'admin' }) =>
    fetchJson<{ announcement: SystemAnnouncement }>('/api/v1/admin/announcements', {
      method: 'POST',
      headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
      body: JSON.stringify(payload),
    }),

  adminPublishAnnouncement: (id: string) =>
    fetchJson<{ announcement: SystemAnnouncement }>(
      `/api/v1/admin/announcements/${id}/publish`,
      {
        method: 'POST',
        headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
      }
    ),

  adminDeleteAnnouncement: (id: string) =>
    fetchJson<{ deleted: boolean }>(`/api/v1/admin/announcements/${id}`, {
      method: 'DELETE',
      headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
    }),
};
