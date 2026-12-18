import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Clock } from 'lucide-react';

interface ResourceTopic {
  id: string;
  title: string;
  summary: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  readTime: string;
  sampleContent: string;
}

const RESOURCES: ResourceTopic[] = [
  {
    id: 'forex-intro',
    title: 'Understanding Forex Trading',
    summary: 'How currency pairs are quoted, what base and quote currencies mean, and how global sessions operate.',
    level: 'Beginner',
    readTime: '5 min read',
    sampleContent:
      'Sample educational content: In EUR/USD, EUR is the base currency and USD is the quote currency. A quote of 1.0850 means 1 Euro equals 1.0850 US Dollars.',
  },
  {
    id: 'binary-intro',
    title: 'Introduction to Binary Options',
    summary: 'Understand fixed-outcome contracts, reference levels, expiration times, and full-loss risk.',
    level: 'Beginner',
    readTime: '4 min read',
    sampleContent:
      'Sample educational content: Binary options settle based on whether a condition (such as finishing above or below a reference price) is met at expiration. Losing the entire invested amount is possible.',
  },
  {
    id: 'candlesticks',
    title: 'Reading Candlestick Charts',
    summary: 'Learn how Open, High, Low, and Close values form bullish and bearish candlesticks.',
    level: 'Beginner',
    readTime: '6 min read',
    sampleContent:
      'Sample educational content: The thick body shows the distance between Open and Close, while the upper and lower wicks mark the High and Low reached during that timeframe.',
  },
  {
    id: 'market-trends',
    title: 'Understanding Market Trends',
    summary: 'Identify uptrends, downtrends, and sideways consolidation across different timeframes.',
    level: 'Intermediate',
    readTime: '6 min read',
    sampleContent:
      'Sample educational content: Uptrends form higher highs and higher lows; downtrends form lower highs and lower lows; sideways markets move within horizontal ranges.',
  },
  {
    id: 'indicators',
    title: 'Technical Indicators Explained',
    summary: 'An introduction to RSI, MACD, Moving Averages, and Bollinger Bands as analytical tools.',
    level: 'Intermediate',
    readTime: '7 min read',
    sampleContent:
      'Sample educational content: Moving averages smooth historical price data, while momentum oscillators like RSI help compare recent gains against recent losses.',
  },
  {
    id: 'risk-mgmt',
    title: 'Risk Management Fundamentals',
    summary: 'Why capital preservation, position sizing, and daily loss limits matter in every market.',
    level: 'Advanced',
    readTime: '5 min read',
    sampleContent:
      'Sample educational content: Risk management defines how much capital you are willing to risk before entering a position, helping prevent a single loss from damaging an account.',
  },
];

export const FeaturedResourcesSection: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          FEATURED TOPICS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          POPULAR LEARNING TOPICS
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RESOURCES.map((item) => {
          const isOpen = expandedId === item.id;
          return (
            <article
              key={item.id}
              className="feature-card-surface flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-gradient-to-br from-[#28104B]/70 to-[#0B0518]/90 px-4 py-3">
                  <BookOpen className="h-5 w-5 text-[#D79EFF]" />
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/20 px-2 py-0.5 font-semibold text-[#D79EFF]">
                      {item.level}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#C9B8E8]">
                      <Clock className="h-3 w-3" />
                      {item.readTime}
                    </span>
                  </div>
                </div>

                <h3 className="font-display mt-4 text-sm font-bold text-white uppercase">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{item.summary}</p>

                {isOpen && (
                  <p className="mt-3 rounded-xl border border-[#9B46FF]/35 bg-[#080412]/90 p-3 text-xs leading-relaxed text-[#E6DCF8]">
                    {item.sampleContent}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] transition-colors hover:text-white"
              >
                <span>{isOpen ? 'Close Preview' : 'Read More'}</span>
                {isOpen ? (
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
