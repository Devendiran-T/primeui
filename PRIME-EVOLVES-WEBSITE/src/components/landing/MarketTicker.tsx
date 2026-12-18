import React from 'react';
import { BarChart3, Calendar, BellDot } from 'lucide-react';

export interface MarketTickerItem {
  id: string;
  iconType: 'chart' | 'us-flag' | 'calendar' | 'alert';
  text: string;
  highlight?: string;
  suffix?: string;
}

export const DEFAULT_TICKER_ITEMS: MarketTickerItem[] = [
  {
    id: 'usd-high-impact',
    iconType: 'chart',
    text: 'USD HIGH IMPACT',
  },
  {
    id: 'usd-zone',
    iconType: 'us-flag',
    text: 'USD ZONE FOR',
    highlight: '12:30',
    suffix: 'NDEX MM',
  },
  {
    id: 'high-impact',
    iconType: 'calendar',
    text: 'HIGH IMPACT',
  },
  {
    id: 'usd-holiday',
    iconType: 'us-flag',
    text: 'USD HOLIDAY',
    highlight: 'RAYDOLLS (WED)',
  },
  {
    id: 'fomc-speech',
    iconType: 'alert',
    text: 'FOMC MEMBER SPEECH',
  },
];

const UsFlagIcon: React.FC = () => (
  <svg
    width="14"
    height="10"
    viewBox="0 0 18 12"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0 rounded-[1.5px] shadow-sm"
    aria-hidden="true"
  >
    <rect width="18" height="12" fill="#B22234" />
    <path
      d="M0 1.85H18M0 3.7H18M0 5.55H18M0 7.4H18M0 9.25H18M0 11.1H18"
      stroke="#FFFFFF"
      strokeWidth="0.92"
    />
    <rect width="7.5" height="6.5" fill="#3C3B6E" />
    <circle cx="1.6" cy="1.5" r="0.4" fill="#FFFFFF" />
    <circle cx="3.3" cy="1.5" r="0.4" fill="#FFFFFF" />
    <circle cx="5.0" cy="1.5" r="0.4" fill="#FFFFFF" />
    <circle cx="2.4" cy="3.1" r="0.4" fill="#FFFFFF" />
    <circle cx="4.2" cy="3.1" r="0.4" fill="#FFFFFF" />
    <circle cx="5.9" cy="3.1" r="0.4" fill="#FFFFFF" />
    <circle cx="1.6" cy="4.7" r="0.4" fill="#FFFFFF" />
    <circle cx="3.3" cy="4.7" r="0.4" fill="#FFFFFF" />
    <circle cx="5.0" cy="4.7" r="0.4" fill="#FFFFFF" />
  </svg>
);

const renderTickerIcon = (type: MarketTickerItem['iconType']) => {
  switch (type) {
    case 'chart':
      return <BarChart3 className="h-3 w-3 shrink-0 text-[#A855F7]" aria-hidden="true" />;
    case 'us-flag':
      return <UsFlagIcon />;
    case 'calendar':
      return <Calendar className="h-3 w-3 shrink-0 text-[#A855F7]" aria-hidden="true" />;
    case 'alert':
      return <BellDot className="h-3 w-3 shrink-0 text-[#A855F7]" aria-hidden="true" />;
  }
};

interface MarketTickerProps {
  items?: MarketTickerItem[];
}

const TickerSegment: React.FC<{ items: MarketTickerItem[]; keyPrefix: string }> = ({
  items,
  keyPrefix,
}) => (
  <div className="flex shrink-0 items-center gap-2 pr-2">
    {items.map((item) => (
      <div
        key={`${keyPrefix}-${item.id}`}
        className="inline-flex h-[22px] w-fit shrink-0 items-center gap-1.5 px-[7px] text-[10px] leading-none font-medium tracking-[0.06em] text-[#C9B8E8] uppercase"
      >
        {renderTickerIcon(item.iconType)}
        <span className="whitespace-nowrap">
          {item.text}
          {item.highlight && (
            <span className="ml-1 font-bold text-white">{item.highlight}</span>
          )}
          {item.suffix && <span className="ml-1 text-[#C9B8E8]">{item.suffix}</span>}
        </span>
      </div>
    ))}
  </div>
);

export const MarketTicker: React.FC<MarketTickerProps> = ({
  items = DEFAULT_TICKER_ITEMS,
}) => {
  return (
    <div
      role="region"
      aria-label="Live market news ticker"
      className="ticker-container relative z-30 h-7 w-full overflow-hidden border-b border-[#8B20FF]/25 bg-[#05030C]/95 backdrop-blur-md"
    >
      <div className="animate-ticker-ltr flex h-full w-max items-center">
        <TickerSegment items={items} keyPrefix="a" />
        <TickerSegment items={items} keyPrefix="b" />
      </div>
    </div>
  );
};
