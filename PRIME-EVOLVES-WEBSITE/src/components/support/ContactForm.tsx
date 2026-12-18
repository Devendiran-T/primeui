import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Paperclip, RotateCcw, Send } from 'lucide-react';
import { supportApi } from '../../services/supportApi';
import type { SupportCategory, SupportPriority, SupportTicket } from '../../types/support';

const CATEGORIES: SupportCategory[] = [
  'General Inquiry',
  'Account Issues',
  'Login Problems',
  'Technical Support',
  'Payment Issues',
  'Bug Report',
  'Feature Request',
  'Other',
];

const PRIORITIES: SupportPriority[] = ['Low', 'Normal', 'High', 'Urgent'];
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'application/pdf', 'text/plain'];
const MAX_BYTES = 5 * 1024 * 1024;

export const ContactForm: React.FC<{ onTicketCreated?: (ticket: SupportTicket) => void }> = ({
  onTicketCreated,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportCategory>('General Inquiry');
  const [priority, setPriority] = useState<SupportPriority>('Normal');
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    base64Content: string;
  } | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setAttachment(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        attachment: 'Allowed file types: PNG, JPG, PDF, TXT.',
      }));
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrors((prev) => ({ ...prev, attachment: 'File size must not exceed 5MB.' }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64Content = result.includes(',') ? result.split(',')[1] : result;
      setAttachment({ fileName: file.name, mimeType: file.type, base64Content });
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.attachment;
        return copy;
      });
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Full name is required (min 2 chars).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Valid email address is required.';
    }
    if (subject.trim().length < 3 || subject.trim().length > 160) {
      next.subject = 'Subject must be between 3 and 160 characters.';
    }
    if (message.trim().length < 10 || message.trim().length > 4000) {
      next.message = 'Message must be between 10 and 4000 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleReset = () => {
    setFullName('');
    setEmail('');
    setSubject('');
    setCategory('General Inquiry');
    setPriority('Normal');
    setMessage('');
    setAttachment(null);
    setErrors({});
    setServerError(null);
    setCreatedTicket(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setCreatedTicket(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await supportApi.submitContact({
        fullName: fullName.trim(),
        email: email.trim(),
        subject: subject.trim(),
        category,
        priority,
        message: message.trim(),
        attachment: attachment ?? undefined,
      });
      setCreatedTicket(res.ticket);
      onTicketCreated?.(res.ticket);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="contact-form" className="feature-card-surface rounded-2xl p-6">
      <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
        Submit a Support Request
      </h2>
      <p className="mt-1 text-xs text-[#C9B8E8]">
        Fill out the form below to receive a unique support ticket number.
      </p>

      {createdTicket && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 p-3.5 text-xs text-emerald-100"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <p className="font-bold">Support Request Submitted</p>
            <p className="mt-0.5">
              Ticket Number:{' '}
              <strong data-testid="created-ticket-number" className="text-white">
                {createdTicket.ticket_number}
              </strong>
            </p>
          </div>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sup-name" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Full Name
            </label>
            <input
              id="sup-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
            />
            {errors.fullName && <p className="mt-1 text-[11px] text-rose-400">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="sup-email" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Email Address
            </label>
            <input
              id="sup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-[11px] text-rose-400">{errors.email}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="sup-subject" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
            Subject
          </label>
          <input
            id="sup-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
          />
          {errors.subject && <p className="mt-1 text-[11px] text-rose-400">{errors.subject}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sup-cat" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Category
            </label>
            <select
              id="sup-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportCategory)}
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sup-prio" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Priority
            </label>
            <select
              id="sup-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as SupportPriority)}
              className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="sup-msg" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
            Message
          </label>
          <textarea
            id="sup-msg"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
          />
          {errors.message && <p className="mt-1 text-[11px] text-rose-400">{errors.message}</p>}
        </div>

        <div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#E6DCF8] hover:border-[#9B46FF]/50">
            <Paperclip className="h-3.5 w-3.5 text-[#B44CFF]" />
            <span>{attachment ? attachment.fileName : 'Attach file (optional, max 5MB)'}</span>
            <input type="file" onChange={handleFileChange} className="hidden" />
          </label>
          {errors.attachment && (
            <p className="mt-1 text-[11px] text-rose-400">{errors.attachment}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_22px_rgba(139,32,255,0.6)] disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>{isSubmitting ? 'Submitting...' : 'Submit Request'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#C9B8E8] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Form</span>
          </button>
        </div>
      </form>
    </div>
  );
};
