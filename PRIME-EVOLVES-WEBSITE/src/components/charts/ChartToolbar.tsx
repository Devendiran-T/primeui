import React, { useState } from 'react';
import {
  Activity,
  AreaChart as AreaIcon,
  CandlestickChart,
  ChevronRight,
  FunctionSquare,
  Maximize2,
  Minimize2,
  PencilRuler,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChartType } from '../../types/market';

interface ChartToolbarProps {
  chartType: ChartType;
  onChartTypeChange: (type: ChartType) => void;
  timeframe: string;
  supportedTimeframes: string[];
  onTimeframeChange: (tf: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onGoToLive: () => void;
  showDrawingToolbar: boolean;
  onToggleDrawingToolbar: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  candleSpacing: number;
  onCandleSpacingChange: (spacing: number) => void;
  lineWidth: number;
  onLineWidthChange: (width: number) => void;
  areaOpacity: number;
  onAreaOpacityChange: (opacity: number) => void;
}

const CHART_TYPES: Array<{
  id: ChartType;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'candlestick', label: 'Candles', Icon: CandlestickChart },
  { id: 'line', label: 'Line', Icon: Activity },
  { id: 'area', label: 'Area', Icon: AreaIcon },
];

export const ChartToolbar: React.FC<ChartToolbarProps> = ({
  chartType,
  onChartTypeChange,
  timeframe,
  supportedTimeframes,
  onTimeframeChange,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onGoToLive,
  showDrawingToolbar,
  onToggleDrawingToolbar,
  isFullscreen,
  onToggleFullscreen,
  candleSpacing,
  onCandleSpacingChange,
  lineWidth,
  onLineWidthChange,
  areaOpacity,
  onAreaOpacityChange,
}) => {
  const [showStylePanel, setShowStylePanel] = useState(false);
  const [showIndicatorsNote, setShowIndicatorsNote] = useState(false);

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0518]/80 px-2.5 py-2">
      {/* Chart Type Selector */}
      <div className="flex items-center gap-1" role="group" aria-label="Chart Type">
        {CHART_TYPES.map(({ id, label, Icon }) => {
          const active = chartType === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChartTypeChange(id)}
              aria-pressed={active}
              title={`${label} Chart`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 ${
                active
                  ? 'bg-[#8B20FF] text-white shadow-[0_0_12px_rgba(139,32,255,0.55)]'
                  : 'text-[#C9B8E8] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Timeframe Selector (only supported timeframes rendered) */}
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Timeframe">
        {supportedTimeframes.map((tf) => {
          const active = timeframe === tf;
          return (
            <button
              key={tf}
              type="button"
              onClick={() => onTimeframeChange(tf)}
              aria-pressed={active}
              title={`Timeframe ${tf}`}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-all duration-150 ${
                active
                  ? 'border border-[#B44CFF] bg-[#8B20FF]/30 text-white shadow-[0_0_10px_rgba(139,32,255,0.35)]'
                  : 'text-[#A996CC] hover:bg-white/10 hover:text-white'
              }`}
            >
              {tf}
            </button>
          );
        })}
      </div>

      {/* Shortcuts, Zoom, Live & Settings */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setShowIndicatorsNote((p) => !p)}
          aria-label="Indicators shortcut"
          title="Indicators"
          className={`rounded-lg border p-1.5 transition-colors ${
            showIndicatorsNote
              ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
              : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/50 hover:text-white'
          }`}
        >
          <FunctionSquare className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleDrawingToolbar}
          aria-label="Toggle drawing tools"
          title="Drawing Tools"
          aria-pressed={showDrawingToolbar}
          className={`rounded-lg border p-1.5 transition-colors ${
            showDrawingToolbar
              ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
              : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/50 hover:text-white'
          }`}
        >
          <PencilRuler className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px bg-white/10" />

        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom In"
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/50 hover:text-white"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom Out"
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/50 hover:text-white"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          aria-label="Reset zoom"
          title="Reset Chart View"
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/50 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onGoToLive}
          aria-label="Go to live candle"
          title="Return to Latest Data"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/50 hover:text-white"
        >
          <span>Live</span>
          <ChevronRight className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={() => setShowStylePanel((p) => !p)}
          aria-label="Chart display settings"
          title="Chart Settings"
          aria-expanded={showStylePanel}
          className={`rounded-lg border p-1.5 transition-colors ${
            showStylePanel
              ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
              : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/50 hover:text-white'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit full-screen mode' : 'Full-screen mode'}
          title={isFullscreen ? 'Exit Full-Screen' : 'Full-Screen Mode'}
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-[#C9B8E8] transition-colors hover:border-[#9B46FF]/50 hover:text-white"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5 text-[#B44CFF]" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5 text-[#B44CFF]" />
          )}
        </button>
      </div>

      {/* Indicators Shortcut Info Popover */}
      {showIndicatorsNote && (
        <div className="absolute top-full right-16 z-30 mt-2 w-60 rounded-xl border border-[#9B46FF]/50 bg-[#0D061C]/95 p-3 text-xs text-[#C9B8E8] shadow-2xl backdrop-blur-xl">
          <p className="font-display text-[11px] font-bold tracking-wider text-white uppercase">
            Technical Indicators
          </p>
          <p className="mt-1 text-[11px] text-[#A996CC]">
            RSI, MACD, Bollinger Bands, and EMA overlays are scheduled for the Indicators module.
          </p>
        </div>
      )}

      {/* Adjustable Spacing / Line Thickness / Area Opacity Popover */}
      {showStylePanel && (
        <div className="absolute top-full right-0 z-30 mt-2 w-64 space-y-3 rounded-xl border border-[#9B46FF]/50 bg-[#0D061C]/95 p-3 shadow-2xl backdrop-blur-xl">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#C9B8E8]">
              <span>Candle Spacing</span>
              <span className="font-semibold text-white">{candleSpacing}px</span>
            </div>
            <input
              type="range"
              min={3}
              max={18}
              value={candleSpacing}
              onChange={(e) => onCandleSpacingChange(Number(e.target.value))}
              className="w-full accent-[#8B20FF]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#C9B8E8]">
              <span>Line Thickness</span>
              <span className="font-semibold text-white">{lineWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={lineWidth}
              onChange={(e) => onLineWidthChange(Number(e.target.value))}
              className="w-full accent-[#8B20FF]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#C9B8E8]">
              <span>Area Opacity</span>
              <span className="font-semibold text-white">{Math.round(areaOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              value={Math.round(areaOpacity * 100)}
              onChange={(e) => onAreaOpacityChange(Number(e.target.value) / 100)}
              className="w-full accent-[#8B20FF]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
