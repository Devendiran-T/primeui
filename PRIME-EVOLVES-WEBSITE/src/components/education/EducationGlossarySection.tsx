import React, { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

interface GlossaryEntry {
  term: string;
  definition: string;
  example: string;
}

const GLOSSARY: GlossaryEntry[] = [
  { term: 'Asset', definition: 'A financial instrument with economic value that can be traded.', example: 'Example: EUR/USD, Apple stock (AAPL), or Gold (XAU/USD).' },
  { term: 'Bid', definition: 'The highest price a buyer is currently willing to pay for an asset.', example: 'Example: If EUR/USD Bid is 1.0850, buyers offer 1.0850 per Euro.' },
  { term: 'Ask', definition: 'The lowest price a seller is currently willing to accept for an asset.', example: 'Example: If EUR/USD Ask is 1.0852, sellers ask 1.0852 per Euro.' },
  { term: 'Spread', definition: 'The difference between the Ask price and the Bid price.', example: 'Example: Ask 1.0852 minus Bid 1.0850 equals a 0.0002 (2 pip) spread.' },
  { term: 'Liquidity', definition: 'How quickly an asset can be bought or sold without major price disruption.', example: 'Example: Major Forex pairs like EUR/USD typically have high liquidity.' },
  { term: 'Volatility', definition: 'The degree of variation in an asset’s price over time.', example: 'Example: Rapid 5% price swings indicate higher volatility than 0.2% moves.' },
  { term: 'Bullish', definition: 'Expecting or experiencing rising market prices.', example: 'Example: A series of higher highs and higher lows.' },
  { term: 'Bearish', definition: 'Expecting or experiencing falling market prices.', example: 'Example: A series of lower highs and lower lows.' },
  { term: 'Candlestick', definition: 'A chart bar displaying Open, High, Low, and Close prices for one period.', example: 'Example: A 15-minute candlestick summarizes price action over 15 minutes.' },
  { term: 'Timeframe', definition: 'The duration represented by a single candle or bar on a chart.', example: 'Example: 1m, 15m, 1H, or 1D.' },
  { term: 'Expiration', definition: 'The exact timestamp when a time-bound contract settles.', example: 'Example: A 5-minute contract expires 5 minutes after entry.' },
  { term: 'Payout', definition: 'The predetermined return received if a contract’s condition is satisfied.', example: 'Example: A fixed percentage return specified before contract entry.' },
  { term: 'Support', definition: 'A price zone where buying interest may slow or pause a decline.', example: 'Example: Price repeatedly bouncing upward near $100.' },
  { term: 'Resistance', definition: 'A price zone where selling pressure may slow or pause an advance.', example: 'Example: Price repeatedly stalling near $120.' },
  { term: 'RSI', definition: 'Relative Strength Index, a momentum oscillator ranging from 0 to 100.', example: 'Example: Used to study whether recent moves are relatively stretched.' },
  { term: 'MACD', definition: 'Moving Average Convergence Divergence, tracking momentum between two EMAs.', example: 'Example: Comparing a 12-period EMA and a 26-period EMA.' },
  { term: 'EMA', definition: 'Exponential Moving Average, giving greater weight to recent prices.', example: 'Example: 20-period EMA reacts faster to new candles than a 20-period SMA.' },
  { term: 'SMA', definition: 'Simple Moving Average, calculating the equal-weighted mean of past closes.', example: 'Example: 50-day SMA averages the closing prices of the last 50 days.' },
];

const LETTERS = ['ALL', ...Array.from(new Set(GLOSSARY.map((g) => g.term[0].toUpperCase()))).sort()];

export const EducationGlossarySection: React.FC = () => {
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState('ALL');
  const [expandedTerm, setExpandedTerm] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY.filter((item) => {
      const matchesLetter = letter === 'ALL' || item.term[0].toUpperCase() === letter;
      const matchesQuery =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q);
      return matchesLetter && matchesQuery;
    });
  }, [query, letter]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          TRADING GLOSSARY
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          THE LANGUAGE OF FINANCIAL MARKETS
        </h2>

        <div className="relative mx-auto mt-5 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search glossary terms..."
            aria-label="Search glossary terms"
            className="w-full rounded-full border border-[#9B46FF]/45 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-xs text-white placeholder-[#9A89B8] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
          />
        </div>

        {/* Alphabetical Filter */}
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {LETTERS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLetter(l)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                letter === l
                  ? 'border-[#B44CFF] bg-[#8B20FF]/30 text-white'
                  : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/45'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((entry) => {
          const isOpen = expandedTerm === entry.term;
          return (
            <div key={entry.term} className="feature-card-surface rounded-2xl p-4">
              <button
                type="button"
                onClick={() => setExpandedTerm(isOpen ? null : entry.term)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="font-display text-sm font-bold text-white uppercase">
                  {entry.term}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#B44CFF] transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{entry.definition}</p>
              {isOpen && (
                <p className="mt-2.5 rounded-xl border border-[#9B46FF]/30 bg-[#080412]/90 p-2.5 text-[11px] text-[#E6DCF8]">
                  {entry.example}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
