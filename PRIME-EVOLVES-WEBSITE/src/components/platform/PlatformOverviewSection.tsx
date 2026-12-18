import React, { useState } from 'react';
import {
  Activity,
  Brain,
  CandlestickChart,
  ChevronDown,
  ChevronUp,
  Globe2,
  Settings2,
  ShieldCheck,
} from 'lucide-react';

interface CapabilityCard {
  id: string;
  title: string;
  description: string;
  detail: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CAPABILITIES: CapabilityCard[] = [
  {
    id: 'market-access',
    title: 'Market Access',
    description: 'Explore different financial market categories.',
    detail:
      'Browse structured categories across Forex, Cryptocurrencies, Commodities, Stocks, Indices, and isolated OTC instruments.',
    Icon: Globe2,
  },
  {
    id: 'advanced-charts',
    title: 'Advanced Charts',
    description: 'Understand market movements through chart visualization.',
    detail:
      'Inspect price action across Candlestick, Line, and Area views with multi-timeframe switching, crosshair inspection, and drawing tools.',
    Icon: CandlestickChart,
  },
  {
    id: 'technical-analysis',
    title: 'Technical Analysis',
    description: 'Explore indicators and analytical tools.',
    detail:
      'Combine trend lines, Fibonacci retracements, and planned indicator overlays to study market structure and price levels.',
    Icon: Activity,
  },
  {
    id: 'ai-intelligence',
    title: 'AI Market Intelligence',
    description: 'Understand market conditions through AI-assisted explanations.',
    detail:
      'AI-assisted educational summaries help explain trend regimes, volatility shifts, and chart context without promising guaranteed outcomes.',
    Icon: Brain,
  },
  {
    id: 'trading-management',
    title: 'Trading Management',
    description: 'Discover trade tracking and account features.',
    detail:
      'Designed to organize session history, risk awareness, and transparent account records in one unified workspace.',
    Icon: ShieldCheck,
  },
  {
    id: 'personalized-experience',
    title: 'Personalized Experience',
    description: 'Explore platform customization and user settings.',
    detail:
      'Customize chart styles, preferred timeframes, saved drawings, and recently viewed instruments for a tailored workflow.',
    Icon: Settings2,
  },
];

export const PlatformOverviewSection: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section
      id="platform-overview"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          PLATFORM OVERVIEW
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          ONE ECOSYSTEM. MULTIPLE POSSIBILITIES.
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAPABILITIES.map(({ id, title, description, detail, Icon }) => {
          const isOpen = expandedId === id;
          return (
            <article
              key={id}
              className="feature-card-surface flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                  <Icon className="h-5 w-5 text-[#D79EFF]" />
                </div>
                <h3 className="font-display mt-4 text-sm font-bold tracking-wide text-white uppercase">
                  {title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
                  {description}
                </p>

                {isOpen && (
                  <p className="mt-3 rounded-xl border border-[#9B46FF]/30 bg-[#0B0518]/80 p-3 text-xs leading-relaxed text-[#E6DCF8]">
                    {detail}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : id)}
                aria-expanded={isOpen}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] transition-colors hover:text-white"
              >
                <span>{isOpen ? 'Show Less' : 'Learn More'}</span>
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
