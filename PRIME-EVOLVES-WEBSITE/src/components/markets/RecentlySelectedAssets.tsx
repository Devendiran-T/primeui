import React from 'react';
import { Clock } from 'lucide-react';
import type { MarketAsset } from '../../types/market';

interface RecentlySelectedAssetsProps {
  assets: MarketAsset[];
  selectedAssetId?: string | null;
  onSelectAsset: (asset: MarketAsset) => void;
}

export const RecentlySelectedAssets: React.FC<RecentlySelectedAssetsProps> = ({
  assets,
  selectedAssetId,
  onSelectAsset,
}) => {
  if (assets.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#C9B8E8] uppercase">
        <Clock className="h-3.5 w-3.5 text-[#B44CFF]" />
        <span>Recently Selected</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {assets.map((asset) => {
          const isSelected = asset.id === selectedAssetId;
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => onSelectAsset(asset)}
              title={`${asset.name} (${asset.market_type})`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isSelected
                  ? 'border-[#B44CFF] bg-[#8B20FF]/30 text-white'
                  : 'border-white/10 bg-white/5 text-[#E6DCF8] hover:border-[#9B46FF]/55 hover:bg-[#8B20FF]/15'
              }`}
            >
              <span>{asset.icon}</span>
              <span className="font-semibold">{asset.symbol}</span>
              {asset.is_otc && (
                <span className="rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300">
                  OTC
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
