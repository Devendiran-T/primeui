import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Send, Trash2 } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import { supportApi } from '../services/supportApi';
import type {
  AdminSupportStats,
  FaqCategory,
  SupportFaq,
  SupportPriority,
  SupportStatus,
  SupportTicket,
} from '../types/support';

const STATUSES: SupportStatus[] = [
  'Open',
  'In Progress',
  'Waiting for User',
  'Resolved',
  'Closed',
];
const PRIORITIES: SupportPriority[] = ['Low', 'Normal', 'High', 'Urgent'];
const FAQ_CATS: FaqCategory[] = [
  'General Questions',
  'Account & Registration',
  'Login & Security',
  'Platform Usage',
  'Trading Education',
  'Payments & Transactions',
  'Technical Issues',
];

export const AdminSupportPage: React.FC = () => {
  const [stats, setStats] = useState<AdminSupportStats | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [faqs, setFaqs] = useState<SupportFaq[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [adminReply, setAdminReply] = useState('');

  // FAQ form
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('General Questions');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [tRes, fRes] = await Promise.all([
        supportApi.getAdminTickets({
          q: searchQ,
          status: statusFilter,
          priority: priorityFilter,
        }),
        supportApi.adminGetFaqs(),
      ]);
      setStats(tRes.stats);
      setTickets(tRes.tickets);
      setFaqs(fRes.faqs);
    } catch {
      // ignore
    }
  }, [searchQ, statusFilter, priorityFilter]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleStatusChange = async (ticketId: string, status: SupportStatus) => {
    await supportApi.adminUpdateStatus(ticketId, status);
    await loadAdminData();
  };

  const handlePriorityChange = async (ticketId: string, priority: SupportPriority) => {
    await supportApi.adminUpdatePriority(ticketId, priority);
    await loadAdminData();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !adminReply.trim()) return;
    await supportApi.adminReply(activeTicket.id, adminReply.trim());
    setAdminReply('');
    await loadAdminData();
  };

  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;
    await supportApi.adminCreateFaq({
      category: faqCategory,
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
      display_order: faqs.length + 1,
      is_published: true,
    });
    setFaqQuestion('');
    setFaqAnswer('');
    await loadAdminData();
  };

  const handleToggleFaqPublish = async (faq: SupportFaq) => {
    await supportApi.adminUpdateFaq(faq.id, { is_published: !faq.is_published });
    await loadAdminData();
  };

  const handleDeleteFaq = async (faqId: string) => {
    await supportApi.adminDeleteFaq(faqId);
    await loadAdminData();
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-display text-2xl font-bold tracking-wider text-white uppercase">
          Admin Support Dashboard
        </h1>

        {/* Real DB Statistics */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Tickets', value: stats.total },
              { label: 'Open Tickets', value: stats.open },
              { label: 'In Progress', value: stats.inProgress },
              { label: 'Waiting for User', value: stats.waitingForUser },
              { label: 'Resolved Tickets', value: stats.resolved },
              { label: 'Urgent Tickets', value: stats.urgent },
            ].map((s) => (
              <div key={s.label} className="feature-card-surface rounded-2xl p-4">
                <p className="text-[10px] font-semibold text-[#A996CC] uppercase">{s.label}</p>
                <p className="font-display mt-2 text-2xl font-bold text-white">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Ticket Management */}
        <section className="feature-card-surface space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold text-white uppercase">
              Ticket Management
            </h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#B44CFF]" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search ticket # or user..."
                  aria-label="Search admin tickets"
                  className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] py-1.5 pr-3 pl-8 text-xs text-white"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status"
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter priority"
                className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ALL">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] text-[#A996CC] uppercase">
                  <th className="py-2 pr-3">Ticket #</th>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Priority</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-3 font-bold text-[#D79EFF]">{t.ticket_number}</td>
                    <td className="py-2.5 pr-3">{t.full_name}</td>
                    <td className="py-2.5 pr-3 text-white">{t.subject}</td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={t.priority}
                        onChange={(e) =>
                          void handlePriorityChange(t.id, e.target.value as SupportPriority)
                        }
                        className="rounded-lg border border-white/15 bg-[#0B0518] px-2 py-1 text-[11px]"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          void handleStatusChange(t.id, e.target.value as SupportStatus)
                        }
                        className="rounded-lg border border-white/15 bg-[#0B0518] px-2 py-1 text-[11px]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveTicket(t)}
                        className="rounded-lg border border-[#9B46FF]/45 bg-[#8B20FF]/20 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Reply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeTicket && (
            <form onSubmit={handleSendReply} className="flex gap-2 border-t border-white/10 pt-3">
              <input
                type="text"
                value={adminReply}
                onChange={(e) => setAdminReply(e.target.value)}
                placeholder={`Reply to ${activeTicket.ticket_number}...`}
                className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Reply</span>
              </button>
            </form>
          )}
        </section>

        {/* Admin FAQ Management */}
        <section className="feature-card-surface space-y-4 rounded-2xl p-5">
          <h2 className="font-display text-sm font-bold text-white uppercase">
            FAQ Management
          </h2>

          <form onSubmit={handleCreateFaq} className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <select
              value={faqCategory}
              onChange={(e) => setFaqCategory(e.target.value as FaqCategory)}
              className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white md:col-span-3"
            >
              {FAQ_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={faqQuestion}
              onChange={(e) => setFaqQuestion(e.target.value)}
              placeholder="New FAQ question..."
              className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white md:col-span-4"
            />
            <input
              type="text"
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              placeholder="FAQ answer..."
              className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white md:col-span-3"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white md:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add FAQ</span>
            </button>
          </form>

          <div className="space-y-2">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0518]/80 px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="text-[10px] text-[#D79EFF] uppercase">{faq.category}</span>
                  <p className="font-semibold text-white">{faq.question}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleFaqPublish(faq)}
                    className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${
                      faq.is_published
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-500/40 bg-slate-500/15 text-slate-300'
                    }`}
                  >
                    {faq.is_published ? 'Published' : 'Unpublished'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteFaq(faq.id)}
                    aria-label={`Delete FAQ ${faq.question}`}
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
