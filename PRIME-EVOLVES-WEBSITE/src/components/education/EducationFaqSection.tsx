import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const EDUCATION_FAQS = [
  {
    q: '1. Can beginners learn trading?',
    a: 'Yes. Anyone can start by learning core market terminology, how prices move, and how risk management works before exploring financial markets.',
  },
  {
    q: '2. What should I learn first?',
    a: 'Begin with Trading Fundamentals: understand buyers and sellers, Bid/Ask prices, Spread, candlesticks, and the difference between trading and investing.',
  },
  {
    q: '3. What is technical analysis?',
    a: 'Technical analysis is the study of historical price charts, patterns, support/resistance levels, and indicators to understand market behavior.',
  },
  {
    q: '4. What are binary options?',
    a: 'Binary options are fixed-outcome financial contracts whose settlement depends on whether a specified price condition is met at a predetermined expiration time.',
  },
  {
    q: '5. What is the difference between Forex and binary options?',
    a: 'In Forex, profit or loss scales with how far a currency pair moves and how long a position is open. In binary options, payout and potential loss are fixed at entry and depend on expiration.',
  },
  {
    q: '6. What is market volatility?',
    a: 'Market volatility describes how quickly and widely an asset’s price fluctuates over a given timeframe.',
  },
  {
    q: '7. Why is risk management important?',
    a: 'Risk management helps protect capital and limit potential losses during unfavorable market movements.',
  },
  {
    q: '8. Can trading result in financial loss?',
    a: 'Yes. Trading always involves risk, and losing part or all of the invested capital—including the full amount in binary options—is possible.',
  },
];

export const EducationFaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          LEARNING FAQ
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="mt-8 space-y-2.5">
        {EDUCATION_FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="feature-card-surface overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="font-display text-xs font-bold tracking-wide text-white sm:text-sm">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#B44CFF] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-white/10 px-5 py-3.5 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
