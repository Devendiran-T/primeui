import React from 'react';
import { Check, SearchX } from 'lucide-react';
import type { MarketAsset } from '../../types/market';
import { AssetStatus } from './AssetStatus';

interface AssetListProps {
  assets: MarketAsset[];
  selectedAssetId?: string | null;
  highlightedIndex?: number;
  onSelectAsset: (asset: MarketAsset) => void;
  isLoading?: boolean;
  searchQuery?: string;
}

export const AssetList: React.FC<AssetListProps> = ({
  assets,
  selectedAssetId,
  highlightedIndex = -1,
  onSelectAsset,
  isLoading = false,
  searchQuery = '',
}) => {
  if (isLoading) {
    return (
      <div className="space-y-2 py-4" aria-busy="true">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-14 animate-pulse rounded-xl border border-white/5 bg-white/5"
          />
        ))}
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#9B46FF]/20 bg-[#0B0518]/60 px-4 py-10 text-center">
        <SearchX className="h-8 w-8 text-[#B44CFF]/75" />
        <p className="mt-2.5 text-sm font-semibold text-white">No matching assets found</p>
        <p className="mt-1 max-w-xs text-xs text-[#A996CC]">
          {searchQuery
            ? `No instruments match "${searchQuery}" under the current filters.`
            : 'No instruments match the selected category and availability filters.'}
        </p>
      </div>
    );
  }

  return (
    <div
      role="listbox"
      aria-label="Trading assets"
      className="max-h-[430px] space-y-1.5 overflow-y-auto pr-1"
    >
      {assets.map((asset, idx) => {
        const isSelected = asset.id === selectedAssetId;
        const isHighlighted = idx === highlightedIndex;

        return (
          <button
            key={asset.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => onSelectAsset(asset)}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 ${
              isSelected
                ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_16px_rgba(139,32,255,0.35)]'
                : isHighlighted
                  ? 'border-[#9B46FF]/75 bg-[#8B20FF]/15'
                  : 'border-white/10 bg-[#0D061B]/75 hover:border-[#9B46FF]/50 hover:bg-[#160A2D]/80'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-base"
                aria-hidden="true"
              >
                {asset.icon}
              </span>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-xs font-bold tracking-wider text-white">
                    {asset.symbol}
                  </span>
                  {asset.is_otc && (
                    <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-300 uppercase">
                      OTC
                    </span>
                  )}
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[#B44CFF]" aria-label="Selected" />
                  )}
                </div>

                <p className="truncate text-[11px] text-[#C9B8E8]">{asset.name}</p>
                <p className="text-[10px] text-[#8E7AB5]">{asset.market_type}</p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <AssetStatus status={asset.status} reason={asset.status_reason} compact />
              <p className="mt-1 text-[10px] text-[#8E7AB5]">{asset.provider_name}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
