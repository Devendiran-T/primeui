import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface FeatureCardItem {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  route: string;
}

interface FeatureCardProps {
  item: FeatureCardItem;
  onSelect: (item: FeatureCardItem) => void;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ item, onSelect }) => {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${item.code}: ${item.title} — ${item.description}`}
      className="feature-card-surface group pointer-events-auto relative flex h-full min-h-[118px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-xl px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF] sm:min-h-[126px]"
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-[10px] font-medium tracking-[0.14em] text-[#C9B8E8] uppercase">
          {item.code}
        </span>

        {item.badge && (
          <span className="rounded-full border border-[#9B46FF]/75 bg-[#3A196E]/85 px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] text-white uppercase shadow-[0_0_12px_rgba(139,32,255,0.45)]">
            {item.badge}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition-all duration-300 group-hover:scale-105"
          style={{
            filter: 'drop-shadow(0 0 6px rgba(180, 76, 255, 0.55))',
          }}
        >
          <Icon
            className="h-5 w-5 stroke-[1.6] text-[#F1E8FF] transition-all duration-300 group-hover:text-white group-hover:drop-shadow-[0_0_10px_rgba(180,76,255,0.95)]"
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm leading-snug font-semibold tracking-tight text-white sm:text-[15px]">
            {item.title}
          </h2>
          <p className="mt-0.5 text-[11px] leading-tight text-[#C9B8E8]/85">
            {item.description}
          </p>
        </div>
      </div>
    </button>
  );
};
