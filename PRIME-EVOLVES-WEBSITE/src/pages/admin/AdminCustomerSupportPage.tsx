import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  RotateCcw,
  Send,
  StickyNote,
  UserPlus,
} from 'lucide-react';

type Tab = 'dashboard' | 'tickets' | 'agents' | 'analytics';

const ADMIN_HEADERS = {
  'Content-Type': 'application/json',
  'x-user-role': 'admin',
  'x-user-id': 'admin-staff',
};

interface TicketSummary {
  id: string;
  ticket_number: string;
  user_id: string;
  full_name: string;
  email: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
}

interface TicketAdminDetail {
  ticket: TicketSummary & { description: string };
  messages: Array<{ id: string; sender_type: string; message: string; created_at: string }>;
  internal_notes: Array<{ id: string; admin_id: string; note: string; created_at: string }>;
  assignments: Array<{ id: string; agent_id: string; assigned_at: string }>;
  status_history: Array<{ id: string; previous_status: string; new_status: string; created_at: string }>;
  escalations: Array<{ id: string; reason: string; escalated_to_role: string; created_at: string }>;
  customer: { user_id: string; full_name: string; email: string; account_status: string } | null;
}

export const AdminCustomerSupportPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState<{
    total_tickets: number;
    open_tickets: number;
    in_progress_tickets: number;
    waiting_tickets: number;
    resolved_tickets: number;
    escalated_tickets: number;
    unassigned_tickets: number;
    avg_resolution_hours: number;
    status_distribution: Record<string, number>;
    priority_distribution: Record<string, number>;
    category_distribution: Record<string, number>;
  } | null>(null);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [agents, setAgents] = useState<Array<{ id: string; email: string; role: string; assigned_tickets: number }>>([]);
  const [detail, setDetail] = useState<TicketAdminDetail | null>(null);

  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [assignAgentId, setAssignAgentId] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [dRes, tRes, aRes] = await Promise.all([
        fetch('/api/v1/admin/support/dashboard', { headers: ADMIN_HEADERS }),
        fetch('/api/v1/admin/support/tickets', { headers: ADMIN_HEADERS }),
        fetch('/api/v1/admin/support/agents', { headers: ADMIN_HEADERS }),
      ]);
      if (dRes.ok) setDashboard(await dRes.json());
      if (tRes.ok) setTickets(((await tRes.json()) as { tickets: TicketSummary[] }).tickets);
      if (aRes.ok) setAgents(((await aRes.json()) as { agents: typeof agents }).agents);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openDetail = async (ticketId: string) => {
    const res = await fetch(`/api/v1/admin/support/tickets/${ticketId}`, { headers: ADMIN_HEADERS });
    if (res.ok) setDetail(await res.json());
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !replyText.trim()) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/reply`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ message: replyText.trim() }),
    });
    setReplyText('');
    setFeedback('Reply sent to customer.');
    await openDetail(detail.ticket.id);
    await loadAll();
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !noteText.trim()) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/internal-notes`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ note: noteText.trim() }),
    });
    setNoteText('');
    setFeedback('Internal note saved.');
    await openDetail(detail.ticket.id);
  };

  const handleAssign = async () => {
    if (!detail || !assignAgentId.trim()) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/assign`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ agent_id: assignAgentId.trim() }),
    });
    setAssignAgentId('');
    setFeedback('Ticket assigned.');
    await openDetail(detail.ticket.id);
    await loadAll();
  };

  const handleEscalate = async () => {
    if (!detail || !escalateReason.trim()) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/escalate`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
      body: JSON.stringify({
        reason: escalateReason.trim(),
        escalated_to_role: 'Super Admin',
        explanation: escalateReason.trim(),
      }),
    });
    setEscalateReason('');
    setFeedback('Ticket escalated.');
    await openDetail(detail.ticket.id);
    await loadAll();
  };

  const handleResolve = async () => {
    if (!detail) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/resolve`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
    });
    setFeedback('Ticket marked resolved.');
    await openDetail(detail.ticket.id);
    await loadAll();
  };

  const handleReopen = async () => {
    if (!detail) return;
    await fetch(`/api/v1/admin/support/tickets/${detail.ticket.id}/reopen`, {
      method: 'POST',
      headers: ADMIN_HEADERS,
    });
    setFeedback('Ticket reopened.');
    await openDetail(detail.ticket.id);
    await loadAll();
  };

  return (
    <div className="min-h-screen w-full bg-[#03020A] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-[1400px] space-y-6">
        <div>
          <Link
            to="/control-center/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[#D79EFF] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Control Center</span>
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-wider text-white uppercase">
            Admin Support &amp; Customer Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['dashboard', 'tickets', 'agents', 'analytics'] as const).map((t) => (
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
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Tickets', value: dashboard.total_tickets },
              { label: 'Open Tickets', value: dashboard.open_tickets },
              { label: 'In Progress', value: dashboard.in_progress_tickets },
              { label: 'Resolved Tickets', value: dashboard.resolved_tickets },
              { label: 'Escalated Tickets', value: dashboard.escalated_tickets },
              { label: 'Unassigned Tickets', value: dashboard.unassigned_tickets },
              { label: 'Avg Resolution (hrs)', value: dashboard.avg_resolution_hours },
              { label: 'Waiting for User', value: dashboard.waiting_tickets },
            ].map((card) => (
              <div key={card.label} className="feature-card-surface rounded-2xl p-4">
                <p className="text-[10px] text-[#A996CC] uppercase">{card.label}</p>
                <p className="font-display mt-2 text-2xl font-bold text-white">{card.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'tickets' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="feature-card-surface space-y-2 rounded-2xl p-4 lg:col-span-4">
              <h2 className="font-display text-xs font-bold text-white uppercase">
                All Tickets ({tickets.length})
              </h2>
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void openDetail(t.id)}
                  className={`w-full rounded-xl border p-3 text-left text-xs ${
                    detail?.ticket.id === t.id
                      ? 'border-[#B44CFF] bg-[#8B20FF]/25'
                      : 'border-white/10 bg-[#080412]/80'
                  }`}
                >
                  <div className="flex justify-between text-[10px]">
                    <span className="font-bold text-[#D79EFF]">{t.ticket_number}</span>
                    <span>{t.status}</span>
                  </div>
                  <p className="mt-1 font-semibold text-white">{t.subject}</p>
                  <p className="text-[10px] text-[#A996CC]">
                    {t.full_name} · {t.priority}
                  </p>
                </button>
              ))}
            </div>

            <div className="feature-card-surface space-y-4 rounded-2xl p-5 lg:col-span-8">
              {detail ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[10px] font-bold text-[#D79EFF]">
                        {detail.ticket.ticket_number} · {detail.ticket.status} · {detail.ticket.priority}
                      </span>
                      <h2 className="font-display text-base font-bold text-white">
                        {detail.ticket.subject}
                      </h2>
                      <p className="text-xs text-[#A996CC]">
                        Customer: {detail.ticket.full_name} ({detail.ticket.email})
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleResolve()}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReopen()}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reopen
                      </button>
                    </div>
                  </div>

                  {/* Conversation */}
                  <div className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-white uppercase">
                      <MessageSquare className="h-3.5 w-3.5 text-[#B44CFF]" />
                      Conversation
                    </h3>
                    {detail.messages.map((m) => (
                      <div key={m.id} className="rounded-xl border border-white/10 bg-[#080412]/80 p-3 text-xs">
                        <span className="text-[10px] font-bold text-[#D79EFF] uppercase">
                          {m.sender_type}
                        </span>
                        <p className="mt-1 text-[#E6DCF8]">{m.message}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleReply} className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Reply to customer..."
                      className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Reply
                    </button>
                  </form>

                  {/* Internal Notes (Admin Only) */}
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase">
                      <StickyNote className="h-3.5 w-3.5" />
                      Internal Notes (Admin Only)
                    </h3>
                    {detail.internal_notes.map((n) => (
                      <div key={n.id} className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-xs text-amber-100">
                        {n.note}
                      </div>
                    ))}
                    <form onSubmit={handleAddNote} className="flex gap-2">
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add private internal note..."
                        className="flex-1 rounded-xl border border-amber-400/35 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Add Note
                      </button>
                    </form>
                  </div>

                  {/* Assign & Escalate */}
                  <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={assignAgentId}
                        onChange={(e) => setAssignAgentId(e.target.value)}
                        placeholder="Agent ID..."
                        className="flex-1 rounded-xl border border-white/15 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAssign()}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Assign
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={escalateReason}
                        onChange={(e) => setEscalateReason(e.target.value)}
                        placeholder="Escalation reason..."
                        className="flex-1 rounded-xl border border-rose-500/40 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleEscalate()}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Escalate
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="py-12 text-center text-xs text-[#A996CC]">
                  Select a ticket to inspect customer details, replies, notes, and escalations.
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'agents' && (
          <div className="feature-card-surface space-y-2 rounded-2xl p-5 text-xs">
            {agents.length === 0 ? (
              <p className="text-[#A996CC]">No active admin/support agents provisioned yet.</p>
            ) : (
              agents.map((a) => (
                <div key={a.id} className="flex justify-between rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3">
                  <div>
                    <p className="font-bold text-white">{a.email}</p>
                    <p className="text-[#D79EFF]">{a.role}</p>
                  </div>
                  <span className="font-semibold text-white">
                    {a.assigned_tickets} assigned
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'analytics' && dashboard && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { title: 'Status Distribution', data: dashboard.status_distribution },
              { title: 'Priority Distribution', data: dashboard.priority_distribution },
              { title: 'Category Distribution', data: dashboard.category_distribution },
            ].map((block) => (
              <div key={block.title} className="feature-card-surface rounded-2xl p-5 text-xs">
                <h3 className="font-display text-xs font-bold text-white uppercase">
                  {block.title}
                </h3>
                <div className="mt-3 space-y-2">
                  {Object.entries(block.data).length === 0 ? (
                    <p className="text-[#A996CC]">No data recorded yet.</p>
                  ) : (
                    Object.entries(block.data).map(([k, v]) => (
                      <div key={k} className="flex justify-between rounded-lg bg-white/5 px-3 py-1.5">
                        <span className="text-[#C9B8E8]">{k}</span>
                        <span className="font-bold text-white">{v}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
