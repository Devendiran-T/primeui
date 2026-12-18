import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const PLATFORM_FAQS = [
  {
    q: '1. What is PRIME EVOLVES?',
    a: 'PRIME EVOLVES is a modern trading and market-education ecosystem designed to bring structured market access, visualization tools, and analytical concepts together in one interface.',
  },
  {
    q: '2. What markets does the platform cover?',
    a: 'The ecosystem organizes coverage across Forex, Cryptocurrency, Commodities, Stocks, Indices, and isolated OTC Markets.',
  },
  {
    q: '3. Does the platform support AI market analysis?',
    a: 'PRIME EVOLVES is designed around AI-assisted educational explanations of market structure, trend regimes, and volatility—without guaranteeing trading outcomes.',
  },
  {
    q: '4. What analytical tools are available?',
    a: 'The platform introduces multi-timeframe charting concepts, Candlestick/Line/Area views, drawing tools (trend lines, Fibonacci retracements, annotations), and educational market breakdowns.',
  },
  {
    q: '5. Is PRIME EVOLVES accessible on mobile?',
    a: 'Yes. The web interface is built with responsive layouts for desktop, tablet, and mobile viewports.',
  },
  {
    q: '6. How does the platform handle market data?',
    a: 'Market categories are isolated by provider configuration and display availability status honestly, without substituting or fabricating live market prices.',
  },
  {
    q: '7. Is trading risk-free?',
    a: 'No. Financial trading involves significant risk, and losses are possible—including the potential loss of the entire amount invested in certain products.',
  },
];

export const PlatformFaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          PLATFORM FAQ
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="mt-8 space-y-2.5">
        {PLATFORM_FAQS.map((item, idx) => {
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
