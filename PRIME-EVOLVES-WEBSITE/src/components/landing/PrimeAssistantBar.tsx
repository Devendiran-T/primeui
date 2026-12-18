import React, { useState } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { Search, Sparkles } from 'lucide-react';

interface PrimeAssistantBarProps {
  progress: MotionValue<number>;
  prefersReducedMotion: boolean;
}

export const PrimeAssistantBar: React.FC<PrimeAssistantBarProps> = ({
  progress,
  prefersReducedMotion,
}) => {
  const [query, setQuery] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const opacity = useTransform(progress, [0.36, 0.72], [0, 1]);
  const y = useTransform(progress, [0.36, 0.72], prefersReducedMotion ? [0, 0] : [22, 0]);
  const scale = useTransform(progress, [0.36, 0.72], prefersReducedMotion ? [1, 1] : [0.97, 1]);
  const pointerEvents = useTransform(progress, (v) => (v >= 0.45 ? 'auto' : 'none'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(true);
  };

  return (
    <motion.div
      style={{ opacity, y, scale, pointerEvents }}
      className="mx-auto w-full max-w-[780px] px-4 sm:px-6"
    >
      <div className="mb-2 flex items-center justify-center gap-2 sm:justify-start">
        <span className="font-display text-[11px] font-semibold tracking-[0.26em] text-[#D7B5FF] uppercase sm:text-xs">
          PRIME ASSISTANT
        </span>
        <span className="h-[1px] flex-1 bg-gradient-to-r from-[#9B46FF]/50 to-transparent hidden sm:block" />
      </div>

      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Prime Assistant Search"
        className="group relative flex w-full items-center rounded-2xl border border-[#9B46FF]/45 bg-[#090514]/75 px-3.5 py-2.5 backdrop-blur-md transition-colors duration-200 focus-within:border-[#B44CFF]/90 sm:px-4 sm:py-3"
        style={{
          boxShadow:
            '0 10px 30px rgba(0, 0, 0, 0.55), 0 0 24px rgba(139, 32, 255, 0.16), inset 0 1px 0 rgba(210, 170, 255, 0.14)',
        }}
      >
        <div
          className="mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#9B46FF]/40 bg-[#230D41]/70 text-[#D79EFF]"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (submittedNotice) setSubmittedNotice(false);
          }}
          placeholder="Ask Prime Assistant about brokers, markets or trading..."
          aria-label="PRIME ASSISTANT"
          className="w-full min-w-0 bg-transparent text-xs text-white placeholder-[#B7A6D8]/70 focus:outline-none sm:text-sm"
        />

        <button
          type="submit"
          aria-label="Submit Prime Assistant query"
          className="ml-2.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#9B46FF]/55 bg-[#8B20FF]/25 text-[#F1E8FF] transition-all duration-200 hover:border-[#B44CFF] hover:bg-[#8B20FF]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF]"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      {submittedNotice && (
        <p className="mt-2 text-center text-[11px] tracking-wide text-[#C9B8E8]/80 sm:text-left">
          Prime Assistant AI backend is not connected yet. Placeholder preview only.
        </p>
      )}
    </motion.div>
  );
};
