import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { notificationApi, type AppNotification } from '../../services/notificationApi';

export const NotificationBellDropdown: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);

  const loadLatest = async () => {
    try {
      const res = await notificationApi.getNotifications({ limit: 5 });
      setItems(res.items);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore if backend unreachable
    }
  };

  useEffect(() => {
    void loadLatest();
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadLatest();
  };

  const handleMarkRead = async (id: string) => {
    try {
      const res = await notificationApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? res.notification : n)));
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#9B46FF]/35 bg-[#120726]/75 text-[#E6DCF8] transition-colors hover:border-[#B44CFF] hover:text-white"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            data-testid="unread-badge"
            className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8B20FF] px-1 text-[9px] font-bold text-white"
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="feature-card-surface absolute top-full right-0 z-50 mt-2 w-80 rounded-2xl p-3 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-display text-xs font-bold text-white uppercase">
              Notifications ({unreadCount})
            </span>
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-[#D79EFF] hover:text-white"
            >
              View All
            </Link>
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#A996CC]">No notifications yet.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    n.is_read
                      ? 'border-white/5 bg-[#080412]/70'
                      : 'border-[#B44CFF]/45 bg-[#8B20FF]/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-white">{n.title}</span>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(n.id)}
                        aria-label="Mark notification as read"
                        className="rounded p-0.5 text-[#D79EFF] hover:text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#C9B8E8]">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
