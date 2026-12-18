import React from 'react';

const MOVEMENTS = [
  {
    title: 'Bullish Trend',
    description: 'Market prices generally move upward, forming higher highs and higher lows.',
    accent: 'text-emerald-300',
    diagram: (
      <svg viewBox="0 0 220 90" className="h-24 w-full" aria-hidden="true">
        <line x1="10" y1="80" x2="210" y2="80" stroke="rgba(255,255,255,0.12)" />
        <polyline
          points="15,72 55,52 80,60 125,34 150,42 200,14"
          fill="none"
          stroke="#10B981"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Bearish Trend',
    description: 'Market prices generally move downward, forming lower highs and lower lows.',
    accent: 'text-rose-300',
    diagram: (
      <svg viewBox="0 0 220 90" className="h-24 w-full" aria-hidden="true">
        <line x1="10" y1="80" x2="210" y2="80" stroke="rgba(255,255,255,0.12)" />
        <polyline
          points="15,16 55,36 80,26 125,54 150,45 200,74"
          fill="none"
          stroke="#EF4444"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Sideways Market',
    description: 'Prices move within a relatively limited horizontal range between support and resistance.',
    accent: 'text-[#D79EFF]',
    diagram: (
      <svg viewBox="0 0 220 90" className="h-24 w-full" aria-hidden="true">
        <line x1="10" y1="22" x2="210" y2="22" stroke="rgba(180,76,255,0.4)" strokeDasharray="4 4" />
        <line x1="10" y1="68" x2="210" y2="68" stroke="rgba(180,76,255,0.4)" strokeDasharray="4 4" />
        <polyline
          points="15,45 48,26 82,63 118,28 154,64 200,42"
          fill="none"
          stroke="#B44CFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Volatility',
    description: 'How significantly and quickly market prices change over short periods of time.',
    accent: 'text-amber-300',
    diagram: (
      <svg viewBox="0 0 220 90" className="h-24 w-full" aria-hidden="true">
        <polyline
          points="15,46 38,14 62,76 88,18 114,74 140,12 168,78 200,32"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export const MarketMovementsSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          PRICE BEHAVIOR
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Understanding Market Movements
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MOVEMENTS.map((m) => (
          <article key={m.title} className="feature-card-surface rounded-2xl p-5">
            <div className="rounded-xl border border-white/10 bg-[#080412]/90 p-3">
              {m.diagram}
            </div>
            <h3 className={`font-display mt-4 text-sm font-bold uppercase ${m.accent}`}>
              {m.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{m.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
