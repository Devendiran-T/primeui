import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Send, Trash2 } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import { notificationApi, type SystemAnnouncement } from '../services/notificationApi';

export const AdminAnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [deliveryStats, setDeliveryStats] = useState<
    Array<{ channel: string; status: string; count: number }>
  >([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await notificationApi.adminGetAnnouncements();
      setAnnouncements(res.announcements);
      setDeliveryStats(res.deliveryStats);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await notificationApi.adminCreateAnnouncement({
      title: title.trim(),
      content: content.trim(),
    });
    setTitle('');
    setContent('');
    await load();
  };

  const handlePublish = async (id: string) => {
    await notificationApi.adminPublishAnnouncement(id);
    await load();
  };

  const handleDelete = async (id: string) => {
    await notificationApi.adminDeleteAnnouncement(id);
    await load();
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-display text-2xl font-bold tracking-wider text-white uppercase">
          Admin Announcements &amp; Delivery Logs
        </h1>

        {deliveryStats.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {deliveryStats.map((stat) => (
              <div key={`${stat.channel}-${stat.status}`} className="feature-card-surface rounded-2xl p-4">
                <p className="text-[10px] text-[#A996CC] uppercase">
                  {stat.channel} · {stat.status}
                </p>
                <p className="font-display mt-1 text-xl font-bold text-white">{stat.count}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleCreate} className="feature-card-surface space-y-3 rounded-2xl p-5">
          <h2 className="font-display text-xs font-bold text-white uppercase">
            Create System Announcement
          </h2>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title"
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          />
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Announcement content..."
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#8B20FF] px-5 py-2 text-xs font-semibold text-white uppercase"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Draft</span>
          </button>
        </form>

        <div className="space-y-2.5">
          {announcements.map((a) => (
            <div
              key={a.id}
              className="feature-card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-xs"
            >
              <div>
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#D79EFF] uppercase">
                  {a.status}
                </span>
                <h3 className="mt-1 font-bold text-white">{a.title}</h3>
                <p className="text-[#C9B8E8]">{a.content}</p>
              </div>
              <div className="flex items-center gap-2">
                {a.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => void handlePublish(a.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <Send className="h-3 w-3" />
                    <span>Publish</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(a.id)}
                  aria-label="Delete announcement"
                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
