import React, { useState } from 'react';
import type {
  AssetSortOption,
  AvailabilityFilter,
  MarketAsset,
  MarketCategory,
} from '../../types/market';
import { AssetSearch } from './AssetSearch';
import { AssetCategoryFilter } from './AssetCategoryFilter';
import { RecentlySelectedAssets } from './RecentlySelectedAssets';
import { AssetList } from './AssetList';

interface AssetSelectorProps {
  assets: MarketAsset[];
  recentAssets: MarketAsset[];
  selectedAssetId?: string | null;
  selectedCategory: MarketCategory | 'ALL';
  onCategoryChange: (category: MarketCategory | 'ALL') => void;
  availabilityFilter: AvailabilityFilter;
  onAvailabilityChange: (filter: AvailabilityFilter) => void;
  sortBy: AssetSortOption;
  onSortChange: (sort: AssetSortOption) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectAsset: (asset: MarketAsset) => void;
  isLoading?: boolean;
}

export const AssetSelector: React.FC<AssetSelectorProps> = ({
  assets,
  recentAssets,
  selectedAssetId,
  selectedCategory,
  onCategoryChange,
  availabilityFilter,
  onAvailabilityChange,
  sortBy,
  onSortChange,
  searchQuery,
  onSearchChange,
  onSelectAsset,
  isLoading = false,
}) => {
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (assets.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % assets.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? assets.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      const targetIndex = highlightedIndex >= 0 && highlightedIndex < assets.length ? highlightedIndex : 0;
      const target = assets[targetIndex];
      if (target) {
        e.preventDefault();
        onSelectAsset(target);
      }
    } else if (e.key === 'Escape') {
      onSearchChange('');
      setHighlightedIndex(-1);
    }
  };

  return (
    <section
      aria-label="Asset Selector"
      className="feature-card-surface flex flex-col gap-3 rounded-2xl p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xs font-bold tracking-wider text-white uppercase">
          Asset Selector
        </h2>
        <span className="rounded-full border border-[#9B46FF]/40 bg-[#8B20FF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#E6DCF8]">
          {assets.length} {assets.length === 1 ? 'asset' : 'assets'}
        </span>
      </div>

      <AssetSearch
        value={searchQuery}
        onChange={(q) => {
          onSearchChange(q);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleSearchKeyDown}
      />

      <AssetCategoryFilter
        selectedCategory={selectedCategory}
        onCategoryChange={onCategoryChange}
        availabilityFilter={availabilityFilter}
        onAvailabilityChange={onAvailabilityChange}
        sortBy={sortBy}
        onSortChange={onSortChange}
      />

      <RecentlySelectedAssets
        assets={recentAssets}
        selectedAssetId={selectedAssetId}
        onSelectAsset={onSelectAsset}
      />

      <AssetList
        assets={assets}
        selectedAssetId={selectedAssetId}
        highlightedIndex={highlightedIndex}
        onSelectAsset={onSelectAsset}
        isLoading={isLoading}
        searchQuery={searchQuery}
      />
    </section>
  );
};
