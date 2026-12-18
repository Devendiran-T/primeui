import React, { useState } from 'react';
import {
  BarChart3,
  Binary,
  Bitcoin,
  Building2,
  ChevronDown,
  ChevronUp,
  Coins,
  Globe2,
} from 'lucide-react';

interface TradingCategoryCard {
  id: string;
  title: string;
  summary: string;
  example: string;
  details: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: TradingCategoryCard[] = [
  {
    id: 'forex',
    title: 'Forex Trading',
    summary: 'Trading currency pairs such as EUR/USD and GBP/USD.',
    example: 'Example: EUR/USD, GBP/USD, USD/JPY',
    details:
      'The foreign exchange market is the largest global financial market by daily turnover. Currencies are always quoted in pairs—buying one currency while simultaneously selling another.',
    Icon: Globe2,
  },
  {
    id: 'stocks',
    title: 'Stock Trading',
    summary: 'Buying and selling shares of publicly listed companies.',
    example: 'Example: Apple (AAPL), Microsoft (MSFT)',
    details:
      'Stock trading involves equity shares representing fractional ownership in corporations listed on exchanges such as NYSE or NASDAQ, influenced by earnings, innovation, and macro conditions.',
    Icon: Building2,
  },
  {
    id: 'crypto',
    title: 'Cryptocurrency Trading',
    summary: 'Trading digital assets such as Bitcoin and Ethereum.',
    example: 'Example: BTC/USD, ETH/USD, SOL/USD',
    details:
      'Cryptocurrencies operate on decentralized blockchain networks and trade 24/7. Prices can experience high volatility driven by adoption, protocol upgrades, and market sentiment.',
    Icon: Bitcoin,
  },
  {
    id: 'commodities',
    title: 'Commodities Trading',
    summary: 'Trading commodities such as gold, silver and crude oil.',
    example: 'Example: Gold (XAU/USD), Crude Oil',
    details:
      'Commodities represent raw physical resources—precious metals, energy, and agricultural goods—whose prices respond to global supply chains, geopolitical events, and industrial demand.',
    Icon: Coins,
  },
  {
    id: 'indices',
    title: 'Indices Trading',
    summary: 'Trading financial instruments that track groups of stocks.',
    example: 'Example: S&P 500, NASDAQ 100, DAX 40',
    details:
      'Market indices measure the combined performance of a basket of companies, allowing participants to gain broad exposure to an entire sector or national economy.',
    Icon: BarChart3,
  },
  {
    id: 'binary',
    title: 'Binary Options Trading',
    summary:
      'A type of financial contract with a fixed outcome based on whether a specified condition is met at expiration.',
    example: 'Example: CALL / PUT with fixed expiration',
    details:
      'Binary options have two possible settlement outcomes: a fixed payout if the contract condition is met at expiration, or losing the invested amount if it is not.',
    Icon: Binary,
  },
];

export const TradingTypesSection: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          MARKET CATEGORIES
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Types of Financial Trading
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map(({ id, title, summary, example, details, Icon }) => {
          const isExpanded = expandedId === id;
          return (
            <article
              key={id}
              className="feature-card-surface flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                    <Icon className="h-5 w-5 text-[#D79EFF]" />
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-[#C9B8E8]">
                    {example.replace('Example: ', '')}
                  </span>
                </div>

                <h3 className="font-display mt-4 text-sm font-bold tracking-wide text-white uppercase">
                  {title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
                  {summary}
                </p>

                {isExpanded && (
                  <p className="mt-3 rounded-xl border border-[#9B46FF]/30 bg-[#0B0518]/80 p-3 text-xs leading-relaxed text-[#E6DCF8]">
                    {details}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : id)}
                aria-expanded={isExpanded}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] transition-colors hover:text-white"
              >
                <span>{isExpanded ? 'Show Less' : 'Learn More'}</span>
                {isExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
};
