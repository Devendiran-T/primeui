import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

interface GlossaryTerm {
  term: string;
  definition: string;
  visual?: 'trend_up' | 'trend_down' | 'sideways' | 'candle' | 'spread' | 'support_res';
}

const GLOSSARY_TERMS: GlossaryTerm[] = [
  { term: 'Asset', definition: 'Any financial instrument that can be bought or sold, such as a currency pair, stock, commodity, or index.' },
  { term: 'Currency Pair', definition: 'The quotation of two different currencies against each other (e.g., EUR/USD), showing how much of the quote currency is needed to buy one unit of the base currency.' },
  { term: 'Bid Price', definition: 'The highest price a buyer is currently willing to pay for an asset.', visual: 'spread' },
  { term: 'Ask Price', definition: 'The lowest price a seller is currently willing to accept for an asset.', visual: 'spread' },
  { term: 'Spread', definition: 'The difference between the Ask price and the Bid price, representing a core market transaction cost.', visual: 'spread' },
  { term: 'Volatility', definition: 'A measure of how significantly and rapidly an asset’s price fluctuates over a given period.' },
  { term: 'Liquidity', definition: 'How easily an asset can be bought or sold in the market without causing a drastic price change.' },
  { term: 'Market Trend', definition: 'The general direction in which a market’s price is moving over time.' },
  { term: 'Bullish Market', definition: 'A market environment characterized by rising prices and upward momentum.', visual: 'trend_up' },
  { term: 'Bearish Market', definition: 'A market environment characterized by falling prices and downward momentum.', visual: 'trend_down' },
  { term: 'Sideways Market', definition: 'A market where prices move horizontally within a relatively stable range.', visual: 'sideways' },
  { term: 'Candlestick', definition: 'A price visualization showing the Open, High, Low, and Close prices for a single time interval.', visual: 'candle' },
  { term: 'Timeframe', definition: 'The duration represented by each price bar or candle (for example, 1 minute, 1 hour, or 1 day).' },
  { term: 'Expiration', definition: 'The predetermined date and time when a time-bound contract, such as a binary option, settles.' },
  { term: 'Payout', definition: 'The fixed return paid out on a contract if its specified settlement condition is met.' },
  { term: 'Risk Management', definition: 'Practices used to limit potential losses and protect capital, such as position sizing and setting loss limits.' },
  { term: 'Stop Loss', definition: 'An order or predefined level designed to close a position automatically if the price moves unfavorably beyond a chosen threshold.' },
  { term: 'Support', definition: 'A price area where buying interest has historically been strong enough to slow or reverse a decline.', visual: 'support_res' },
  { term: 'Resistance', definition: 'A price area where selling pressure has historically been strong enough to slow or reverse an advance.', visual: 'support_res' },
];

const MiniIllustration: React.FC<{ kind?: GlossaryTerm['visual'] }> = ({ kind }) => {
  if (!kind) return null;
  if (kind === 'candle') {
    return (
      <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" className="shrink-0">
        <line x1="10" y1="3" x2="10" y2="25" stroke="#10B981" strokeWidth="1.5" />
        <rect x="7" y="8" width="6" height="11" fill="#10B981" rx="1" />
        <line x1="25" y1="4" x2="25" y2="24" stroke="#EF4444" strokeWidth="1.5" />
        <rect x="22" y="9" width="6" height="10" fill="#EF4444" rx="1" />
      </svg>
    );
  }
  if (kind === 'trend_up') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true" className="shrink-0">
        <polyline points="2,20 12,13 18,16 32,4" fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'trend_down') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true" className="shrink-0">
        <polyline points="2,4 12,11 18,8 32,20" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'sideways') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true" className="shrink-0">
        <polyline points="2,12 10,8 18,16 26,9 34,13" fill="none" stroke="#B44CFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'support_res') {
    return (
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true" className="shrink-0">
        <line x1="2" y1="5" x2="34" y2="5" stroke="#EF4444" strokeWidth="1.2" strokeDasharray="3 2" />
        <polyline points="4,18 14,7 22,17 32,7" fill="none" stroke="#D79EFF" strokeWidth="1.5" />
        <line x1="2" y1="19" x2="34" y2="19" stroke="#10B981" strokeWidth="1.2" strokeDasharray="3 2" />
      </svg>
    );
  }
  return (
    <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true" className="shrink-0">
      <line x1="2" y1="8" x2="34" y2="8" stroke="#EF4444" strokeWidth="1.5" />
      <line x1="2" y1="16" x2="34" y2="16" stroke="#10B981" strokeWidth="1.5" />
    </svg>
  );
};

export const TradingGlossarySection: React.FC = () => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          ESSENTIAL VOCABULARY
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Important Trading Terminology
        </h2>

        <div className="relative mx-auto mt-5 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terminology (e.g. Spread, Candlestick, Liquidity)..."
            aria-label="Filter trading terminology"
            className="w-full rounded-full border border-[#9B46FF]/45 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-xs text-white placeholder-[#9A89B8] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
          />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <article
            key={item.term}
            className="feature-card-surface flex flex-col justify-between rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-sm font-bold text-white uppercase">
                {item.term}
              </h3>
              <MiniIllustration kind={item.visual} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{item.definition}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
