import React, { useState } from 'react';
import { BarChart3, Bitcoin, Building2, Coins, Globe2, ShieldAlert } from 'lucide-react';

const MARKET_CATEGORIES = [
  {
    id: 'forex',
    name: 'Forex',
    summary: 'Global currency pairs across major, minor, and cross markets.',
    session: '24/5 Institutional Session',
    Icon: Globe2,
  },
  {
    id: 'crypto',
    name: 'Cryptocurrency',
    summary: 'Leading digital assets paired against USD on continuous networks.',
    session: '24/7 Continuous Market',
    Icon: Bitcoin,
  },
  {
    id: 'commodities',
    name: 'Commodities',
    summary: 'Precious metals and energy benchmarks including gold, silver, and oil.',
    session: 'Global Commodity Hours',
    Icon: Coins,
  },
  {
    id: 'stocks',
    name: 'Stocks',
    summary: 'Shares of major publicly traded technology and global enterprises.',
    session: 'Exchange Trading Hours',
    Icon: Building2,
  },
  {
    id: 'indices',
    name: 'Indices',
    summary: 'Benchmark equity indices tracking regional and sector performance.',
    session: 'Regional Index Hours',
    Icon: BarChart3,
  },
  {
    id: 'otc',
    name: 'OTC Markets',
    summary: 'Dedicated over-the-counter instruments kept strictly separate from live feeds.',
    session: 'Isolated OTC Category',
    Icon: ShieldAlert,
  },
];

export const MarketConnectivitySection: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('forex');
  const active = MARKET_CATEGORIES.find((c) => c.id === selectedId) ?? MARKET_CATEGORIES[0];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          MARKET CONNECTIVITY
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          EXPLORE GLOBAL MARKETS
        </h2>
        <p className="mt-2 text-sm text-[#C9B8E8]">
          Structured market categories designed for clear asset discovery and session awareness.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Interactive Connected-World Globe Visualization */}
        <div className="feature-card-surface flex flex-col items-center justify-center rounded-2xl p-6 text-center lg:col-span-5">
          <div className="relative flex h-52 w-52 items-center justify-center">
            <div className="absolute inset-0 animate-[spin_24s_linear_infinite] rounded-full border border-[#9B46FF]/40" />
            <div className="absolute inset-4 animate-[spin_15s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/45" />
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border border-[#B44CFF]/60 bg-gradient-to-br from-[#2B0F54] to-[#080412] shadow-[0_0_35px_rgba(139,32,255,0.45)]">
              <active.Icon className="h-7 w-7 text-[#D79EFF]" />
              <span className="font-display mt-1.5 text-[11px] font-bold text-white uppercase">
                {active.name}
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs font-semibold text-[#D79EFF]">{active.session}</p>
          <p className="mt-1 max-w-xs text-xs text-[#C9B8E8]">{active.summary}</p>
        </div>

        {/* 6 Market Category Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {MARKET_CATEGORIES.map(({ id, name, summary, session, Icon }) => {
            const isSelected = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                aria-pressed={isSelected}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_20px_rgba(139,32,255,0.4)]'
                    : 'border-white/10 bg-[#0D061B]/80 hover:border-[#9B46FF]/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[#D79EFF]" />
                    <span className="font-display text-xs font-bold text-white uppercase">
                      {name}
                    </span>
                  </div>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#C9B8E8]">
                    {session}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{summary}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
