import React, { useState } from 'react';
import { BellOff, Check } from 'lucide-react';
import type { NotificationItem } from '../../types/dashboard';

interface NotificationsSectionProps {
  items: NotificationItem[];
  onMarkAsRead: (id: string) => void;
}

const CATEGORIES = [
  'ALL',
  'Account Updates',
  'Security Alerts',
  'Platform Announcements',
  'Transaction Updates',
];

export const NotificationsSection: React.FC<NotificationsSectionProps> = ({
  items,
  onMarkAsRead,
}) => {
  const [category, setCategory] = useState('ALL');

  const filtered =
    category === 'ALL' ? items : items.filter((n) => n.category === category);

  return (
    <div className="feature-card-surface space-y-4 rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
          Notification Center
        </h2>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              category === cat
                ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/45'
            }`}
          >
            {cat === 'ALL' ? 'All Notifications' : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#080412]/80 py-10 text-center">
          <BellOff className="h-8 w-8 text-[#9B46FF]/70" />
          <p className="mt-2 text-sm font-semibold text-white">No Notifications</p>
          <p className="mt-1 text-xs text-[#A996CC]">
            You are all caught up. New account and security updates will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-4 ${
                n.read
                  ? 'border-white/10 bg-[#080412]/70'
                  : 'border-[#B44CFF]/50 bg-[#8B20FF]/15'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.read && (
                    <span className="h-2 w-2 rounded-full bg-[#B44CFF]" aria-label="Unread" />
                  )}
                  <span className="text-[10px] font-semibold text-[#D79EFF] uppercase">
                    {n.category}
                  </span>
                  <span className="text-[10px] text-[#8E7AB5]">{n.timestamp}</span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-white">{n.title}</h3>
                <p className="mt-1 text-xs text-[#C9B8E8]">{n.message}</p>
              </div>

              {!n.read && (
                <button
                  type="button"
                  onClick={() => onMarkAsRead(n.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#E6DCF8] hover:text-white"
                >
                  <Check className="h-3 w-3" />
                  <span>Mark as Read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
