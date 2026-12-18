import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOff, Check, CheckCheck, Megaphone, Sliders, Trash2 } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import {
  notificationApi,
  type AppNotification,
  type NotificationPreferencesData,
  type SystemAnnouncement,
} from '../services/notificationApi';

export const NotificationsPage: React.FC = () => {
  const [tab, setTab] = useState<'center' | 'announcements' | 'preferences'>('center');
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreferencesData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [nRes, aRes, pRes] = await Promise.all([
        notificationApi.getNotifications({ limit: 50 }),
        notificationApi.getAnnouncements(),
        notificationApi.getPreferences(),
      ]);
      setItems(nRes.items);
      setUnreadCount(nRes.unreadCount);
      setAnnouncements(aRes.announcements);
      setPrefs(pRes.preferences);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleMarkRead = async (id: string) => {
    const res = await notificationApi.markRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? res.notification : n)));
    setUnreadCount(res.unreadCount);
  };

  const handleMarkAllRead = async () => {
    await notificationApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleDelete = async (id: string) => {
    const res = await notificationApi.deleteNotification(id);
    setItems((prev) => prev.filter((n) => n.id !== id));
    setUnreadCount(res.unreadCount);
  };

  const handleUpdatePrefs = async (updates: Partial<NotificationPreferencesData>) => {
    const res = await notificationApi.updatePreferences(updates);
    setPrefs(res.preferences);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
              PRIME EVOLVES · NOTIFICATIONS
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-wider text-white uppercase">
              Notification Center ({unreadCount} unread)
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'center' && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-2 text-xs font-semibold text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
            <Link
              to="/admin/announcements"
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#E6DCF8] hover:text-white"
            >
              Admin Announcements
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('center')}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
              tab === 'center'
                ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                : 'border-white/10 bg-[#0D061B] text-[#C9B8E8]'
            }`}
          >
            All Notifications
          </button>
          <button
            type="button"
            onClick={() => setTab('announcements')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
              tab === 'announcements'
                ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                : 'border-white/10 bg-[#0D061B] text-[#C9B8E8]'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Announcements ({announcements.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('preferences')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
              tab === 'preferences'
                ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                : 'border-white/10 bg-[#0D061B] text-[#C9B8E8]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Preferences</span>
          </button>
        </div>

        {isLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
        ) : tab === 'center' ? (
          items.length === 0 ? (
            <div className="feature-card-surface flex flex-col items-center justify-center rounded-2xl py-12 text-center">
              <BellOff className="h-8 w-8 text-[#B44CFF]" />
              <p className="mt-2 text-sm font-semibold text-white">No Notifications</p>
              <p className="mt-1 text-xs text-[#A996CC]">
                Real account and support updates will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`feature-card-surface flex flex-wrap items-start justify-between gap-3 rounded-2xl p-4 ${
                    n.is_read ? 'opacity-80' : 'border-[#B44CFF]/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-[10px] text-[#A996CC]">
                      {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#B44CFF]" />}
                      <span className="font-bold text-[#D79EFF] uppercase">{n.category}</span>
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    <h2 className="mt-1 text-sm font-bold text-white">{n.title}</h2>
                    <p className="mt-1 text-xs text-[#C9B8E8]">{n.message}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-white"
                      >
                        <Check className="h-3 w-3" />
                        <span>Mark Read</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDelete(n.id)}
                      aria-label="Delete notification"
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'announcements' ? (
          announcements.length === 0 ? (
            <div className="feature-card-surface rounded-2xl p-8 text-center text-xs text-[#A996CC]">
              No published announcements right now.
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <article key={a.id} className="feature-card-surface rounded-2xl p-5">
                  <div className="flex items-center justify-between text-[10px] text-[#A996CC]">
                    <span className="font-bold text-[#D79EFF] uppercase">
                      System Announcement
                    </span>
                    <span>
                      {a.published_at ? new Date(a.published_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                  <h2 className="font-display mt-2 text-base font-bold text-white">{a.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{a.content}</p>
                </article>
              ))}
            </div>
          )
        ) : prefs ? (
          <div className="feature-card-surface space-y-3 rounded-2xl p-6">
            {!prefs.email_provider_configured && (
              <p className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                Email delivery is not configured in this environment. Only in-app notifications are active.
              </p>
            )}
            {(
              [
                ['account_enabled', 'Account Notifications', false],
                ['security_enabled', 'Security Notifications (Required)', true],
                ['support_enabled', 'Support Notifications', false],
                ['announcements_enabled', 'Product Announcements', false],
                ['in_app_enabled', 'In-App Delivery', false],
              ] as const
            ).map(([key, label, locked]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3 text-xs text-[#E6DCF8]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  disabled={locked}
                  onChange={(e) => void handleUpdatePrefs({ [key]: e.target.checked })}
                  className="h-4 w-4 accent-[#8B20FF]"
                />
              </label>
            ))}
          </div>
        ) : null}
      </main>
    </div>
  );
};
