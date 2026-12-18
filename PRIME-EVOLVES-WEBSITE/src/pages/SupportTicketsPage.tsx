import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Paperclip, RotateCcw, Send, XCircle } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import { supportApi } from '../services/supportApi';
import type { SupportAttachment, SupportMessage, SupportTicket } from '../types/support';

export const SupportTicketsPage: React.FC = () => {
  const [userId] = useState('default-terminal-user');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const [replyText, setReplyText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await supportApi.getUserTickets(userId);
      setTickets(res.tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load support tickets.');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const openTicket = async (ticketId: string) => {
    try {
      const detail = await supportApi.getTicketDetail(ticketId, userId);
      setSelectedTicket(detail.ticket);
      setMessages(detail.messages);
      setAttachments(detail.attachments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load ticket details.');
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    try {
      await supportApi.replyToTicket(selectedTicket.id, userId, replyText.trim());
      setReplyText('');
      await openTicket(selectedTicket.id);
      await loadTickets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    }
  };

  const handleClose = async () => {
    if (!selectedTicket) return;
    await supportApi.closeTicket(selectedTicket.id, userId);
    await openTicket(selectedTicket.id);
    await loadTickets();
  };

  const handleReopen = async () => {
    if (!selectedTicket) return;
    await supportApi.reopenTicket(selectedTicket.id, userId);
    await openTicket(selectedTicket.id);
    await loadTickets();
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs text-[#D79EFF] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Contact &amp; Support</span>
            </Link>
            <h1 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase">
              My Support Tickets
            </h1>
          </div>
          <Link
            to="/contact"
            className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase"
          >
            New Support Request
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Ticket List */}
          <div className="feature-card-surface rounded-2xl p-4 lg:col-span-5">
            <h2 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              Tickets ({tickets.length})
            </h2>

            {isLoading ? (
              <div className="mt-4 flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[#B44CFF]" />
              </div>
            ) : tickets.length === 0 ? (
              <p className="mt-4 text-xs text-[#A996CC]">No support tickets submitted yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void openTicket(t.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      selectedTicket?.id === t.id
                        ? 'border-[#B44CFF] bg-[#8B20FF]/25'
                        : 'border-white/10 bg-[#0B0518]/80 hover:border-[#9B46FF]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#D79EFF]">{t.ticket_number}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 font-semibold text-white">
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">{t.subject}</p>
                    <p className="mt-0.5 text-[10px] text-[#A996CC]">
                      {t.category} · {t.priority}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Ticket Conversation */}
          <div className="feature-card-surface rounded-2xl p-5 lg:col-span-7">
            {selectedTicket ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#D79EFF]">
                      {selectedTicket.ticket_number} · {selectedTicket.category} ·{' '}
                      {selectedTicket.priority}
                    </span>
                    <h2 className="font-display mt-1 text-base font-bold text-white">
                      {selectedTicket.subject}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedTicket.status !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() => void handleClose()}
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-[#E6DCF8] hover:text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Close Ticket</span>
                      </button>
                    )}
                    {(selectedTicket.status === 'Closed' ||
                      selectedTicket.status === 'Resolved') && (
                      <button
                        type="button"
                        onClick={() => void handleReopen()}
                        className="inline-flex items-center gap-1 rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-3 py-1 text-[11px] text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reopen</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs ${
                        m.sender_type === 'admin'
                          ? 'border-[#B44CFF]/45 bg-[#8B20FF]/15'
                          : 'border-white/10 bg-[#0B0518]/85'
                      }`}
                    >
                      <div className="flex justify-between text-[10px] text-[#A996CC]">
                        <span className="font-bold uppercase">
                          {m.sender_type === 'admin' ? 'Support Team' : 'You'}
                        </span>
                        <span>{new Date(m.created_at).toLocaleString()}</span>
                      </div>
                      <p className="mt-1.5 text-[#E6DCF8]">{m.message}</p>
                    </div>
                  ))}
                </div>

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
                    {attachments.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#C9B8E8]"
                      >
                        <Paperclip className="h-3 w-3 text-[#B44CFF]" />
                        {att.file_name}
                      </span>
                    ))}
                  </div>
                )}

                {selectedTicket.status !== 'Closed' && (
                  <form onSubmit={handleReply} className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      aria-label="Reply to ticket"
                      className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white focus:border-[#B44CFF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#8B20FF] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-xs text-[#A996CC]">
                Select a ticket from the list to view conversation history.
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
