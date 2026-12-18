import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: '1. What is trading?',
    a: 'Trading is the buying and selling of financial assets—such as currencies, stocks, commodities, or contracts—with the goal of benefiting from price changes over time.',
  },
  {
    q: '2. How do financial markets work?',
    a: 'Financial markets connect buyers and sellers through exchanges or electronic networks. Prices adjust continuously based on supply, demand, and new information.',
  },
  {
    q: '3. What is binary options trading?',
    a: 'Binary options are fixed-outcome contracts where settlement depends on whether an underlying asset’s price satisfies a specific condition (such as finishing above or below a reference level) at expiration.',
  },
  {
    q: '4. What is the difference between Forex and binary options?',
    a: 'In Forex trading, profit or loss depends on how far a currency pair moves and how long a position is held. In binary options, the payout and potential loss are fixed at the time the contract is entered and depend on the price at expiration.',
  },
  {
    q: '5. What are CALL and PUT?',
    a: 'CALL refers to a contract condition expecting the price to finish above a reference level at expiration, while PUT refers to a condition expecting the price to finish below that reference level.',
  },
  {
    q: '6. What is an expiration time?',
    a: 'Expiration time is the predetermined date and time when a time-bound contract ends and its final outcome is settled.',
  },
  {
    q: '7. What is volatility?',
    a: 'Volatility measures how sharply and quickly an asset’s price fluctuates. Higher volatility means larger price swings in shorter periods.',
  },
  {
    q: '8. Can trading result in financial loss?',
    a: 'Yes. All forms of trading carry risk, including the risk of losing part or all of the capital allocated. Binary options can result in losing the entire amount invested.',
  },
  {
    q: '9. Is trading suitable for beginners?',
    a: 'Beginners should focus on education first—learning market terminology, how price movements work, and risk management principles—before ever considering live participation.',
  },
  {
    q: '10. What is the difference between investing and trading?',
    a: 'Investing typically focuses on holding assets over years for long-term growth or income, whereas trading focuses on shorter-term price movements across minutes, days, or weeks.',
  },
];

export const TradingFaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          QUESTIONS &amp; ANSWERS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="mt-8 space-y-2.5">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className="feature-card-surface overflow-hidden rounded-2xl"
            >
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
