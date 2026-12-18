import React from 'react';
import { ArrowUpDown, Filter } from 'lucide-react';
import type {
  AssetSortOption,
  AvailabilityFilter,
  MarketCategory,
} from '../../types/market';

interface AssetCategoryFilterProps {
  selectedCategory: MarketCategory | 'ALL';
  onCategoryChange: (category: MarketCategory | 'ALL') => void;
  availabilityFilter: AvailabilityFilter;
  onAvailabilityChange: (filter: AvailabilityFilter) => void;
  sortBy: AssetSortOption;
  onSortChange: (sort: AssetSortOption) => void;
}

const CATEGORY_OPTIONS: Array<{ value: MarketCategory | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Assets' },
  { value: 'LIVE_FOREX', label: 'Live Forex' },
  { value: 'OTC', label: 'OTC' },
  { value: 'CRYPTO', label: 'Crypto' },
  { value: 'COMMODITIES', label: 'Commodities' },
  { value: 'STOCKS', label: 'Stocks' },
  { value: 'INDICES', label: 'Indices' },
];

const AVAILABILITY_OPTIONS: Array<{ value: AvailabilityFilter; label: string }> = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'UNAVAILABLE', label: 'Unavailable' },
];

export const AssetCategoryFilter: React.FC<AssetCategoryFilterProps> = ({
  selectedCategory,
  onCategoryChange,
  availabilityFilter,
  onAvailabilityChange,
  sortBy,
  onSortChange,
}) => {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORY_OPTIONS.map((opt) => {
          const active = selectedCategory === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onCategoryChange(opt.value)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                  : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/40 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-[#B44CFF]" />
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = availabilityFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onAvailabilityChange(opt.value)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#8B20FF]/30 text-white border border-[#9B46FF]/60'
                    : 'text-[#A996CC] hover:bg-white/5 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-1.5 text-[11px] text-[#C9B8E8]">
          <ArrowUpDown className="h-3.5 w-3.5 text-[#B44CFF]" />
          <span className="sr-only">Sort assets</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as AssetSortOption)}
            aria-label="Sort assets"
            className="rounded-lg border border-[#9B46FF]/35 bg-[#0B0518] px-2 py-1 text-[11px] text-white focus:border-[#B44CFF] focus:outline-none"
          >
            <option value="order">Default Order</option>
            <option value="alpha">Alphabetical (A–Z)</option>
            <option value="recent">Recently Selected</option>
            <option value="category">Asset Category</option>
          </select>
        </label>
      </div>
    </div>
  );
};
