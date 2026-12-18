import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, HelpCircle, MessageSquare } from 'lucide-react';

export const SupportSection: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) return;
    setSubmitted(true);
    setSubject('');
    setDetails('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          to="/education"
          className="feature-card-surface rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
        >
          <BookOpen className="h-5 w-5 text-[#D79EFF]" />
          <h3 className="font-display mt-3 text-xs font-bold text-white uppercase">
            Frequently Asked Questions
          </h3>
          <p className="mt-1.5 text-xs text-[#C9B8E8]">
            Browse beginner &amp; platform FAQs in the Education and Platform hubs.
          </p>
        </Link>

        <Link
          to="/platform"
          className="feature-card-surface rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
        >
          <HelpCircle className="h-5 w-5 text-[#D79EFF]" />
          <h3 className="font-display mt-3 text-xs font-bold text-white uppercase">
            Platform Help
          </h3>
          <p className="mt-1.5 text-xs text-[#C9B8E8]">
            Explore platform architecture, security principles, and market coverage.
          </p>
        </Link>

        <Link
          to="/trading"
          className="feature-card-surface rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
        >
          <MessageSquare className="h-5 w-5 text-[#D79EFF]" />
          <h3 className="font-display mt-3 text-xs font-bold text-white uppercase">
            Trading Guide
          </h3>
          <p className="mt-1.5 text-xs text-[#C9B8E8]">
            Review market fundamentals, terminology, and risk disclosures.
          </p>
        </Link>
      </div>

      <div className="feature-card-surface rounded-2xl p-6">
        <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase">
          Contact Support / Report an Issue
        </h2>
        <p className="mt-1 text-xs text-[#C9B8E8]">
          Describe an issue or question regarding your account experience.
        </p>

        {submitted && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/15 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>Your support note has been recorded in this session.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Issue subject"
            aria-label="Issue subject"
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white placeholder-[#8E7AB5] focus:border-[#B44CFF] focus:outline-none"
          />
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe your issue..."
            aria-label="Issue details"
            className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white placeholder-[#8E7AB5] focus:border-[#B44CFF] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase"
          >
            Submit Issue Report
          </button>
        </form>
      </div>
    </div>
  );
};
