import React from 'react';
import {
  Activity,
  BarChart3,
  Bitcoin,
  Building2,
  Coins,
  Globe2,
  ShieldAlert,
} from 'lucide-react';
import type { MarketCategory, MarketEngineInfo } from '../../types/market';

interface MarketEngineSelectorProps {
  engines: MarketEngineInfo[];
  selectedEngine: MarketCategory | 'ALL';
  onSelectEngine: (engine: MarketCategory | 'ALL') => void;
}

const CATEGORY_ICONS: Record<MarketCategory, React.ComponentType<{ className?: string }>> = {
  LIVE_FOREX: Globe2,
  OTC: ShieldAlert,
  CRYPTO: Bitcoin,
  COMMODITIES: Coins,
  STOCKS: Building2,
  INDICES: BarChart3,
};

export const MarketEngineSelector: React.FC<MarketEngineSelectorProps> = ({
  engines,
  selectedEngine,
  onSelectEngine,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Market Engines"
      className="flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedEngine === 'ALL'}
        onClick={() => onSelectEngine('ALL')}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold tracking-wide transition-all duration-200 ${
          selectedEngine === 'ALL'
            ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white shadow-[0_0_20px_rgba(139,32,255,0.45)]'
            : 'border-[#9B46FF]/30 bg-[#120726]/75 text-[#C9B8E8] hover:border-[#9B46FF]/65 hover:text-white'
        }`}
      >
        <Activity className="h-3.5 w-3.5 text-[#B44CFF]" />
        <span>All Markets</span>
      </button>

      {engines.map((engine) => {
        const Icon = CATEGORY_ICONS[engine.id];
        const isActive = selectedEngine === engine.id;
        const providerDown = engine.provider_status !== 'CONNECTED' || !engine.is_authorized;

        return (
          <button
            key={engine.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectEngine(engine.id)}
            className={`group relative inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold tracking-wide transition-all duration-200 ${
              isActive
                ? engine.is_otc
                  ? 'border-amber-400/85 bg-amber-500/20 text-white shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                  : 'border-[#B44CFF] bg-[#8B20FF]/25 text-white shadow-[0_0_20px_rgba(139,32,255,0.45)]'
                : 'border-[#9B46FF]/30 bg-[#120726]/75 text-[#C9B8E8] hover:border-[#9B46FF]/65 hover:text-white'
            }`}
          >
            <Icon
              className={`h-3.5 w-3.5 ${
                engine.is_otc ? 'text-amber-300' : 'text-[#B44CFF]'
              }`}
            />
            <span>{engine.shortLabel}</span>

            {engine.is_otc && (
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-300 uppercase border border-amber-400/35">
                OTC
              </span>
            )}

            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                providerDown
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-white/10 text-[#E6DCF8]'
              }`}
              title={`${engine.available_assets}/${engine.total_assets} available`}
            >
              {engine.available_assets}/{engine.total_assets}
            </span>
          </button>
        );
      })}
    </div>
  );
};
