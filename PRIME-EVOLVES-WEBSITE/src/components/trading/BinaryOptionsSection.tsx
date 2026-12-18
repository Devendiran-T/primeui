import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

const CONTRACT_COMPONENTS = [
  { label: 'Entry Price', desc: 'The market price of the underlying asset when the contract begins.' },
  { label: 'Expiration Time', desc: 'The fixed future timestamp when the contract settles.' },
  { label: 'Strike / Reference Price', desc: 'The benchmark price level used to evaluate the outcome.' },
  { label: 'Potential Payout', desc: 'The predetermined return if the contract condition is satisfied.' },
  { label: 'Potential Loss', desc: 'If the condition is not met at expiration, the invested amount can be lost in full.' },
];

const PROCESS_STEPS = [
  {
    step: 1,
    title: 'Select an underlying asset',
    detail: 'Identify the financial instrument (such as a currency pair, stock, or commodity) the contract references.',
  },
  {
    step: 2,
    title: 'Choose CALL or PUT',
    detail: 'Understand whether the contract evaluates if price finishes above (CALL) or below (PUT) the reference level.',
  },
  {
    step: 3,
    title: "Understand the contract's expiration",
    detail: 'Review the exact expiration duration (e.g., minutes, hours, or end-of-day) when settlement occurs.',
  },
  {
    step: 4,
    title: 'Review the reference price',
    detail: 'Note the strike or reference price level against which the final expiration price will be compared.',
  },
  {
    step: 5,
    title: 'The contract reaches expiration',
    detail: 'Time elapses until the predetermined expiration timestamp is reached.',
  },
  {
    step: 6,
    title: 'The outcome is determined according to the contract conditions',
    detail: 'Settlement is binary: either the condition is met for a fixed payout, or it is not met and the invested amount is lost.',
  },
];

export const BinaryOptionsSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= PROCESS_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const current = PROCESS_STEPS[activeStep];

  return (
    <section
      id="binary-options"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          CONTRACT FUNDAMENTALS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          WHAT ARE BINARY OPTIONS?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
          Binary options are financial contracts in which the outcome depends on whether a
          specified condition, such as the price being above or below a selected level, is
          met at a predetermined expiration time.
        </p>
      </div>

      {/* CALL vs PUT Educational Cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="feature-card-surface rounded-2xl border-emerald-500/35 p-6">
          <div className="flex items-center gap-3">
            <ArrowUpCircle className="h-7 w-7 text-emerald-400" />
            <div>
              <h3 className="font-display text-lg font-bold text-emerald-300 uppercase">
                CALL
              </h3>
              <p className="text-xs text-[#A996CC]">Upward Reference Condition</p>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#E6DCF8]">
            A position based on the expectation that the underlying price will finish above
            the specified reference level.
          </p>
        </div>

        <div className="feature-card-surface rounded-2xl border-rose-500/35 p-6">
          <div className="flex items-center gap-3">
            <ArrowDownCircle className="h-7 w-7 text-rose-400" />
            <div>
              <h3 className="font-display text-lg font-bold text-rose-300 uppercase">
                PUT
              </h3>
              <p className="text-xs text-[#A996CC]">Downward Reference Condition</p>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#E6DCF8]">
            A position based on the expectation that the underlying price will finish below
            the specified reference level.
          </p>
        </div>
      </div>

      {/* Key Contract Elements & Risk Warning */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CONTRACT_COMPONENTS.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#9B46FF]/30 bg-[#0D061B]/80 p-4"
          >
            <h4 className="font-display text-xs font-bold tracking-wide text-[#D79EFF] uppercase">
              {item.label}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-[#C9B8E8]">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p>
          <strong>Important Risk Disclosure:</strong> Binary options carry significant
          financial risk and can result in losing the entire amount invested if the
          contract condition is not met at expiration.
        </p>
      </div>

      {/* Section 7: How Binary Options Work — Interactive 6-Step Educational Illustration */}
      <div className="feature-card-surface mt-10 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#B44CFF] uppercase">
              EDUCATIONAL WALKTHROUGH · NO LIVE EXECUTION
            </p>
            <h3 className="font-display mt-1 text-lg font-bold text-white uppercase">
              How Binary Options Work
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (activeStep >= PROCESS_STEPS.length - 1) setActiveStep(0);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/25 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#8B20FF]/40"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Animate Steps'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveStep(0);
              }}
              aria-label="Reset walkthrough"
              className="rounded-full border border-white/15 bg-white/5 p-1.5 text-[#C9B8E8] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
          {PROCESS_STEPS.map((s, idx) => {
            const isActive = idx === activeStep;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStep(idx);
                }}
                aria-pressed={isActive}
                className={`rounded-xl border p-3 text-left transition-all duration-200 ${
                  isActive
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_16px_rgba(139,32,255,0.4)]'
                    : 'border-white/10 bg-[#0B0518]/80 hover:border-[#9B46FF]/45'
                }`}
              >
                <span className="font-display text-[10px] font-bold text-[#D79EFF]">
                  STEP 0{s.step}
                </span>
                <p className="mt-1 text-xs font-semibold text-white">{s.title}</p>
              </button>
            );
          })}
        </div>

        <motion.div
          key={current.step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-4 rounded-xl border border-[#9B46FF]/35 bg-[#080412]/90 p-4"
        >
          <span className="font-display text-xs font-bold text-[#B44CFF] uppercase">
            Step {current.step} of 6 · {current.title}
          </span>
          <p className="mt-1 text-sm text-[#E6DCF8]">{current.detail}</p>
        </motion.div>
      </div>
    </section>
  );
};
