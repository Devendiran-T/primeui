import React from 'react';
import { Maximize2, Minimize2, Radio } from 'lucide-react';
import type { ChartType, MarketAsset } from '../../types/market';
import { AssetStatus } from '../markets/AssetStatus';

interface ChartHeaderProps {
  asset: MarketAsset | null;
  currentPrice: number | null;
  priceChange: number | null;
  priceChangePercent: number | null;
  chartType: ChartType;
  timeframe: string;
  isSelectingAsset: boolean;
  wsConnected: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

function formatPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) return '—';
  if (price >= 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (price >= 1) return price.toFixed(4);
  return price.toFixed(6);
}

const CHART_TYPE_LABELS: Record<ChartType, string> = {
  candlestick: 'Candlestick',
  line: 'Line',
  area: 'Area',
};

export const ChartHeader: React.FC<ChartHeaderProps> = ({
  asset,
  currentPrice,
  priceChange,
  priceChangePercent,
  chartType,
  timeframe,
  isSelectingAsset,
  wsConnected,
  isFullscreen,
  onToggleFullscreen,
}) => {
  const isPositive = (priceChange ?? 0) >= 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
      {asset ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20 text-lg">
            {asset.icon}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold tracking-wider text-white sm:text-lg">
                {asset.symbol}
              </h2>
              {asset.is_otc && (
                <span className="rounded border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  OTC
                </span>
              )}
              <AssetStatus
                status={isSelectingAsset ? 'CONNECTING' : asset.status}
                reason={asset.status_reason}
                compact
              />
            </div>
            <p className="text-xs text-[#C9B8E8]">
              {asset.name} ·{' '}
              <span className="text-[#9A89B8]">
                {CHART_TYPE_LABELS[chartType]} · {timeframe}
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-sm font-bold text-white uppercase">
            Select a Trading Asset
          </h2>
          <p className="text-xs text-[#A996CC]">
            Choose an instrument to load chart data.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {/* Live Price & Change (Only from real market data) */}
        <div className="flex items-baseline gap-2.5 rounded-xl border border-white/10 bg-[#0B0518]/80 px-3 py-1.5">
          <span
            data-testid="chart-current-price"
            className="font-display text-sm font-bold tracking-wide text-white sm:text-base"
          >
            {formatPrice(currentPrice)}
          </span>
          {priceChange !== null && priceChangePercent !== null && (
            <span
              data-testid="chart-price-change"
              className={`text-xs font-semibold ${
                isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isPositive ? '+' : ''}
              {formatPrice(priceChange)} ({isPositive ? '+' : ''}
              {priceChangePercent.toFixed(2)}%)
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold uppercase ${
            wsConnected
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
          }`}
          title={wsConnected ? 'WebSocket streaming active' : 'WebSocket reconnecting'}
        >
          <Radio className="h-3 w-3" />
          <span className="hidden sm:inline">{wsConnected ? 'Live' : 'Reconnecting'}</span>
        </span>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit full-screen chart' : 'Enter full-screen chart'}
          title={isFullscreen ? 'Exit Full-Screen' : 'Full-Screen Chart'}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#9B46FF]/40 bg-[#120726]/80 px-2.5 py-1.5 text-xs font-semibold text-[#E6DCF8] transition-colors hover:border-[#B44CFF] hover:text-white"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5 text-[#B44CFF]" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5 text-[#B44CFF]" />
          )}
          <span className="hidden md:inline">
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </span>
        </button>
      </div>
    </div>
  );
};
