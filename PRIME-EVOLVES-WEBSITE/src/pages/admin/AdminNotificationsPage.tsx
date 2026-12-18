import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Plus, Send, XCircle } from 'lucide-react';

const ADMIN_HEADERS = {
  'Content-Type': 'application/json',
  'x-user-role': 'admin',
  'x-user-id': 'admin-staff',
};

type Tab = 'dashboard' | 'campaigns' | 'templates';

interface CampaignItem {
  id: string;
  title: string;
  message: string;
  category: string;
  channel: 'in_app' | 'email';
  audience_type: 'all_active' | 'verified' | 'unverified';
  status: string;
  recipient_count: number;
  scheduled_at: string | null;
  sent_at: string | null;
  created_at: string;
}

interface TemplateItem {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string;
  channel: 'in_app' | 'email';
  is_active: boolean;
}

export const AdminNotificationsPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState<{
    total_notifications: number;
    read_notifications: number;
    unread_notifications: number;
    sent_campaigns: number;
    scheduled_campaigns: number;
    draft_campaigns: number;
    failed_deliveries: number;
    email_provider_configured: boolean;
  } | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [audiencePreview, setAudiencePreview] = useState<number>(0);

  // Campaign form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('General Announcement');
  const [channel, setChannel] = useState<'in_app' | 'email'>('in_app');
  const [audienceType, setAudienceType] = useState<'all_active' | 'verified' | 'unverified'>('all_active');
  const [scheduleDate, setScheduleDate] = useState('');

  // Template form
  const [tplName, setTplName] = useState('');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [dRes, cRes, tRes] = await Promise.all([
      fetch('/api/v1/admin/notifications/dashboard', { headers: ADMIN_HEADERS }),
      fetch('/api/v1/admin/notifications', { headers: ADMIN_HEADERS }),
      fetch('/api/v1/admin/notification-templates', { headers: ADMIN_HEADERS }),
    ]);
    if (dRes.ok) setDashboard(await dRes.json());
    if (cRes.ok) setCampaigns(((await cRes.json()) as { campaigns: CampaignItem[] }).campaigns);
    if (tRes.ok) setTemplates(((await tRes.json()) as { templates: TemplateItem[] }).templates);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    fetch(`/api/v1/admin/notifications/audience-preview?audience_type=${audienceType}`, {
      headers: ADMIN_HEADERS,
    })
      .then((r) => (r.ok ? r.json() : { estimated_count: 0 }))
      .then((d: { estimated_count: number }) => setAudiencePreview(d.estimated_count))
      .catch(() => {});
  }, [audienceType]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    const res = await fetch('/api/v1/admin/notifications', {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        title: title.trim(),
        message: message.trim(),
        category,
        channel,
        audience_type: audienceType,
      }),
    });
    if (res.ok) {
      setTitle('');
      setMessage('');
      setFeedback('Draft campaign created.');
      await loadAll();
    }
  };

  const handleSendCampaign = async (id: string) => {
    const res = await fetch(`/api/v1/admin/notifications/${id}/send`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
    });
    if (res.ok) {
      setFeedback('Campaign processed.');
      await loadAll();
    }
  };

  const handleScheduleCampaign = async (id: string) => {
    if (!scheduleDate) return;
    const res = await fetch(`/api/v1/admin/notifications/${id}/schedule`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ scheduled_at: new Date(scheduleDate).toISOString() }),
    });
    if (res.ok) {
      setFeedback('Campaign scheduled.');
      await loadAll();
    }
  };

  const handleCancelCampaign = async (id: string) => {
    const res = await fetch(`/api/v1/admin/notifications/${id}/cancel`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
    });
    if (res.ok) {
      setFeedback('Campaign cancelled.');
      await loadAll();
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplSubject.trim() || !tplBody.trim()) return;
    const res = await fetch('/api/v1/admin/notification-templates', {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        name: tplName.trim(),
        subject: tplSubject.trim(),
        body: tplBody.trim(),
        category: 'General Announcement',
        channel: 'in_app',
      }),
    });
    if (res.ok) {
      setTplName('');
      setTplSubject('');
      setTplBody('');
      setFeedback('Template saved.');
      await loadAll();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#03020A] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-[1360px] space-y-6">
        <div>
          <Link
            to="/control-center/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[#D79EFF] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Control Center</span>
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-wider text-white uppercase">
            Admin Notification &amp; Announcement Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['dashboard', 'campaigns', 'templates'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold capitalize ${
                tab === t
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                  : 'border-white/10 bg-[#0D061B] text-[#C9B8E8]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-200">
            {feedback}
          </div>
        )}

        {tab === 'dashboard' && dashboard && (
          <div className="space-y-4">
            {!dashboard.email_provider_configured && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                Email delivery provider is not configured. In-app Notification Center delivery is active.
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Total Notifications', value: dashboard.total_notifications },
                { label: 'Read Notifications', value: dashboard.read_notifications },
                { label: 'Unread Notifications', value: dashboard.unread_notifications },
                { label: 'Sent Campaigns', value: dashboard.sent_campaigns },
                { label: 'Scheduled Campaigns', value: dashboard.scheduled_campaigns },
                { label: 'Draft Campaigns', value: dashboard.draft_campaigns },
                { label: 'Failed Deliveries', value: dashboard.failed_deliveries },
              ].map((card) => (
                <div key={card.label} className="feature-card-surface rounded-2xl p-4">
                  <p className="text-[10px] text-[#A996CC] uppercase">{card.label}</p>
                  <p className="font-display mt-2 text-2xl font-bold text-white">{card.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'campaigns' && (
          <div className="space-y-6">
            <form onSubmit={handleCreateCampaign} className="feature-card-surface space-y-3 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xs font-bold text-white uppercase">
                  Create Notification Campaign
                </h2>
                <span className="rounded-full bg-[#8B20FF]/25 px-3 py-0.5 text-[10px] font-bold text-[#D79EFF]">
                  Estimated Recipients: {audiencePreview}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Notification title"
                  className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                >
                  <option value="General Announcement">General Announcement</option>
                  <option value="Account Updates">Account Updates</option>
                  <option value="Security Alerts">Security Alerts</option>
                  <option value="Maintenance Updates">Maintenance Updates</option>
                  <option value="Important Notices">Important Notices</option>
                  <option value="Support Updates">Support Updates</option>
                </select>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'in_app' | 'email')}
                  className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                >
                  <option value="in_app">Website Notification Center</option>
                  <option value="email">Email</option>
                </select>
                <select
                  value={audienceType}
                  onChange={(e) => setAudienceType(e.target.value as typeof audienceType)}
                  className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                >
                  <option value="all_active">All Active Users</option>
                  <option value="verified">Verified Accounts Only</option>
                  <option value="unverified">Unverified Accounts Only</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Notification message..."
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#8B20FF] px-5 py-2 text-xs font-semibold text-white uppercase"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Draft
              </button>
            </form>

            <div className="feature-card-surface space-y-2.5 rounded-2xl p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <h2 className="font-display text-xs font-bold text-white uppercase">
                  Campaigns ({campaigns.length})
                </h2>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#0B0518] px-2.5 py-1 text-[11px] text-white"
                />
              </div>

              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3.5"
                >
                  <div>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#D79EFF] uppercase">
                      {c.status}
                    </span>
                    <span className="ml-2 font-bold text-white">{c.title}</span>
                    <p className="mt-1 text-[#A996CC]">
                      {c.category} · {c.channel} · Audience: {c.audience_type} · Sent: {c.recipient_count}
                    </p>
                  </div>
                  {(c.status === 'Draft' || c.status === 'Scheduled') && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSendCampaign(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <Send className="h-3 w-3" />
                        Send Now
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleScheduleCampaign(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <Calendar className="h-3 w-3" />
                        Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCancelCampaign(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600/80 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <XCircle className="h-3 w-3" />
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateTemplate} className="feature-card-surface grid grid-cols-1 gap-3 rounded-2xl p-5 sm:grid-cols-2">
              <input
                type="text"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Template name"
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={tplSubject}
                onChange={(e) => setTplSubject(e.target.value)}
                placeholder="Template subject"
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={2}
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                placeholder="Template body..."
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white sm:col-span-2"
              />
              <button
                type="submit"
                className="w-fit rounded-full bg-[#8B20FF] px-5 py-2 text-xs font-semibold text-white uppercase"
              >
                Save Template
              </button>
            </form>

            <div className="feature-card-surface space-y-2 rounded-2xl p-5 text-xs">
              {templates.map((tpl) => (
                <div key={tpl.id} className="rounded-xl border border-white/10 bg-[#080412]/80 p-3">
                  <p className="font-bold text-white">{tpl.name}</p>
                  <p className="text-[#D79EFF]">{tpl.subject}</p>
                  <p className="mt-1 text-[#A996CC]">{tpl.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
