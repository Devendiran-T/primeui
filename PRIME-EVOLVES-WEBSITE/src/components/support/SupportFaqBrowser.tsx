import React, { useEffect, useState } from 'react';
import { ChevronDown, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import { supportApi } from '../../services/supportApi';
import type { FaqCategory, SupportFaq } from '../../types/support';

const FAQ_CATEGORIES: Array<'ALL' | FaqCategory> = [
  'ALL',
  'General Questions',
  'Account & Registration',
  'Login & Security',
  'Platform Usage',
  'Trading Education',
  'Payments & Transactions',
  'Technical Issues',
];

export const SupportFaqBrowser: React.FC = () => {
  const [faqs, setFaqs] = useState<SupportFaq[]>([]);
  const [category, setCategory] = useState<'ALL' | FaqCategory>('ALL');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await supportApi.getFaqs({ category, q: query });
        if (active) setFaqs(res.faqs);
      } catch {
        if (active) setFaqs([]);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [category, query]);

  const handleFeedback = async (faqId: string, isHelpful: boolean) => {
    try {
      const res = await supportApi.submitFaqFeedback(faqId, isHelpful);
      setFaqs((prev) => prev.map((f) => (f.id === faqId ? res.faq : f)));
    } catch {
      // ignore
    }
  };

  return (
    <section id="support-faqs" className="space-y-5">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          KNOWLEDGE BASE
        </p>
        <h2 className="font-display mt-1.5 text-2xl font-bold tracking-wider text-white uppercase">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="relative mx-auto max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search FAQs..."
          aria-label="Search FAQs"
          className="w-full rounded-full border border-[#9B46FF]/45 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-xs text-white placeholder-[#9A89B8] focus:border-[#B44CFF] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {FAQ_CATEGORIES.map((cat) => (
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
            {cat === 'ALL' ? 'All Categories' : cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-white/5" />
      ) : faqs.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0B0518]/80 p-6 text-center text-xs text-[#A996CC]">
          No FAQs matched your search criteria.
        </div>
      ) : (
        <div className="space-y-2.5">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id} className="feature-card-surface overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span className="text-[10px] font-semibold text-[#D79EFF] uppercase">
                      {faq.category}
                    </span>
                    <p className="font-display mt-0.5 text-xs font-bold text-white sm:text-sm">
                      {faq.question}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#B44CFF] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-white/10 px-5 py-4">
                    <p className="text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
                      {faq.answer}
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-[11px] text-[#A996CC]">
                      <span>Was this helpful?</span>
                      <button
                        type="button"
                        onClick={() => void handleFeedback(faq.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 hover:text-emerald-300"
                      >
                        <ThumbsUp className="h-3 w-3" />
                        <span>Yes ({faq.helpful_count})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFeedback(faq.id, false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 hover:text-rose-300"
                      >
                        <ThumbsDown className="h-3 w-3" />
                        <span>No ({faq.not_helpful_count})</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
