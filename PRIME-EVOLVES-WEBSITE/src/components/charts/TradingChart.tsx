import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type LineWidth,
  type Time,
} from 'lightweight-charts';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import type {
  ActiveDrawingTool,
  CandlePoint,
  ChartDrawing,
  ChartType,
  CrosshairReadout,
  DrawingPoint,
  DrawingToolType,
  MarketAsset,
} from '../../types/market';
import { ChartHeader } from './ChartHeader';
import { ChartToolbar } from './ChartToolbar';
import { DrawingToolbar } from './DrawingToolbar';
import { DrawingOverlay, type CoordConverter } from './DrawingOverlay';

interface TradingChartProps {
  asset: MarketAsset | null;
  candles: CandlePoint[];
  latestCandle: CandlePoint | null;
  chartAvailable: boolean;
  chartStatusReason: string;
  currentPrice: number | null;
  priceChange: number | null;
  priceChangePercent: number | null;
  timeframe: string;
  supportedTimeframes: string[];
  onTimeframeChange: (tf: string) => void;
  isLoadingCandles: boolean;
  isSelectingAsset: boolean;
  candleError: string | null;
  onRetryCandles: () => void;
  onLoadMoreHistory: () => void;
  wsConnected: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  // Drawings
  drawings: ChartDrawing[];
  onCreateDrawing: (
    toolType: DrawingToolType,
    points: DrawingPoint[],
    text?: string | null
  ) => void;
  onUpdateDrawing: (id: string, points: DrawingPoint[]) => void;
  onDeleteDrawing: (id: string) => void;
  onClearDrawings: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const TradingChart: React.FC<TradingChartProps> = ({
  asset,
  candles,
  latestCandle,
  chartAvailable,
  chartStatusReason,
  currentPrice,
  priceChange,
  priceChangePercent,
  timeframe,
  supportedTimeframes,
  onTimeframeChange,
  isLoadingCandles,
  isSelectingAsset,
  candleError,
  onRetryCandles,
  onLoadMoreHistory,
  wsConnected,
  isFullscreen,
  onToggleFullscreen,
  drawings,
  onCreateDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onClearDrawings,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<
    ISeriesApi<'Candlestick'> | ISeriesApi<'Line'> | ISeriesApi<'Area'> | null
  >(null);
  const historyDebounceRef = useRef<number>(0);

  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [candleSpacing, setCandleSpacing] = useState<number>(8);
  const [lineWidth, setLineWidth] = useState<number>(2);
  const [areaOpacity, setAreaOpacity] = useState<number>(0.35);

  const [activeTool, setActiveTool] = useState<ActiveDrawingTool>('crosshair');
  const [drawingToolbarCollapsed, setDrawingToolbarCollapsed] = useState(false);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [crosshair, setCrosshair] = useState<CrosshairReadout | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 420 });
  const [, setRenderTick] = useState(0);

  // Initialize Lightweight Charts instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth || 800,
      height: el.clientHeight || 420,
      layout: {
        background: { type: ColorType.Solid, color: '#070312' },
        textColor: '#C9B8E8',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      grid: {
        vertLines: { color: 'rgba(155, 70, 255, 0.08)' },
        horzLines: { color: 'rgba(155, 70, 255, 0.08)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: 'rgba(180, 76, 255, 0.55)', labelBackgroundColor: '#6B18E8' },
        horzLine: { color: 'rgba(180, 76, 255, 0.55)', labelBackgroundColor: '#6B18E8' },
      },
      rightPriceScale: {
        borderColor: 'rgba(155, 70, 255, 0.25)',
        autoScale: true,
      },
      timeScale: {
        borderColor: 'rgba(155, 70, 255, 0.25)',
        timeVisible: true,
        secondsVisible: false,
        barSpacing: candleSpacing,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
      },
      handleScale: {
        mouseWheel: true,
        pinch: true,
        axisPressedMouseMove: true,
      },
    });

    chartRef.current = chart;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, Math.floor(entry.contentRect.width));
        const h = Math.max(280, Math.floor(entry.contentRect.height));
        chart.applyOptions({ width: w, height: h });
        setDimensions({ width: w, height: h });
        setRenderTick((t) => t + 1);
      }
    });
    ro.observe(el);

    const unsubRange = chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      setRenderTick((t) => t + 1);
      if (range && range.from < 8) {
        const now = Date.now();
        if (now - historyDebounceRef.current > 1500) {
          historyDebounceRef.current = now;
          onLoadMoreHistory();
        }
      }
    });

    return () => {
      if (typeof unsubRange === 'function') {
        (unsubRange as () => void)();
      }
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  // Update candle spacing dynamically
  useEffect(() => {
    chartRef.current?.timeScale().applyOptions({ barSpacing: candleSpacing });
  }, [candleSpacing]);

  // Toggle crosshair guide mode when Cursor vs Crosshair tool is active
  useEffect(() => {
    chartRef.current?.applyOptions({
      crosshair: {
        mode: activeTool === 'select' ? CrosshairMode.Hidden : CrosshairMode.Normal,
      },
    });
  }, [activeTool]);

  // Recreate series when chartType or style options change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (seriesRef.current) {
      chart.removeSeries(seriesRef.current);
      seriesRef.current = null;
    }

    if (chartType === 'candlestick') {
      seriesRef.current = chart.addSeries(CandlestickSeries, {
        upColor: '#10B981',
        downColor: '#EF4444',
        borderVisible: false,
        wickUpColor: '#10B981',
        wickDownColor: '#EF4444',
        priceLineVisible: true,
        priceLineColor: '#B44CFF',
      });
    } else if (chartType === 'line') {
      seriesRef.current = chart.addSeries(LineSeries, {
        color: '#B44CFF',
        lineWidth: lineWidth as LineWidth,
        priceLineVisible: true,
        priceLineColor: '#B44CFF',
      });
    } else {
      seriesRef.current = chart.addSeries(AreaSeries, {
        lineColor: '#B44CFF',
        lineWidth: lineWidth as LineWidth,
        topColor: `rgba(180, 76, 255, ${areaOpacity})`,
        bottomColor: 'rgba(139, 32, 255, 0.02)',
        priceLineVisible: true,
        priceLineColor: '#B44CFF',
      });
    }

    // Populate data immediately if available
    if (candles.length > 0 && seriesRef.current) {
      if (chartType === 'candlestick') {
        (seriesRef.current as ISeriesApi<'Candlestick'>).setData(
          candles.map((c) => ({
            time: c.time as Time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          }))
        );
      } else {
        (seriesRef.current as ISeriesApi<'Line' | 'Area'>).setData(
          candles.map((c) => ({
            time: c.time as Time,
            value: c.close,
          }))
        );
      }
      chart.timeScale().fitContent();
    }

    const handleCrosshair = (param: {
      time?: Time;
      point?: { x: number; y: number };
      seriesData: Map<unknown, unknown>;
    }) => {
      if (!param.time || !param.point || !seriesRef.current) {
        setCrosshair(null);
        return;
      }

      const raw = param.seriesData.get(seriesRef.current) as
        | { open?: number; high?: number; low?: number; close?: number; value?: number }
        | undefined;
      const cursorPrice = seriesRef.current.coordinateToPrice(param.point.y);
      const timeSec = typeof param.time === 'number' ? param.time : null;

      if (!raw) {
        setCrosshair({
          time: timeSec,
          open: null,
          high: null,
          low: null,
          close: null,
          cursorPrice: cursorPrice ?? null,
        });
        return;
      }

      if (typeof raw.open === 'number') {
        setCrosshair({
          time: timeSec,
          open: raw.open,
          high: raw.high ?? null,
          low: raw.low ?? null,
          close: raw.close ?? null,
          cursorPrice: cursorPrice ?? null,
        });
      } else {
        setCrosshair({
          time: timeSec,
          open: null,
          high: null,
          low: null,
          close: raw.value ?? null,
          cursorPrice: cursorPrice ?? null,
        });
      }
    };

    chart.subscribeCrosshairMove(handleCrosshair);
    return () => {
      chart.unsubscribeCrosshairMove(handleCrosshair);
    };
  }, [chartType, lineWidth, areaOpacity, candles]);

  // Smooth incremental live candle update without reloading the entire chart
  useEffect(() => {
    if (!latestCandle || !seriesRef.current) return;
    if (chartType === 'candlestick') {
      (seriesRef.current as ISeriesApi<'Candlestick'>).update({
        time: latestCandle.time as Time,
        open: latestCandle.open,
        high: latestCandle.high,
        low: latestCandle.low,
        close: latestCandle.close,
      });
    } else {
      (seriesRef.current as ISeriesApi<'Line' | 'Area'>).update({
        time: latestCandle.time as Time,
        value: latestCandle.close,
      });
    }
  }, [latestCandle, chartType]);

  // Zoom & scroll controls
  const handleZoomIn = useCallback(() => {
    const ts = chartRef.current?.timeScale();
    const range = ts?.getVisibleLogicalRange();
    if (!ts || !range) return;
    const span = range.to - range.from;
    const delta = span * 0.15;
    ts.setVisibleLogicalRange({ from: range.from + delta, to: range.to - delta });
  }, []);

  const handleZoomOut = useCallback(() => {
    const ts = chartRef.current?.timeScale();
    const range = ts?.getVisibleLogicalRange();
    if (!ts || !range) return;
    const span = range.to - range.from;
    const delta = span * 0.2;
    ts.setVisibleLogicalRange({ from: range.from - delta, to: range.to + delta });
  }, []);

  const handleResetZoom = useCallback(() => {
    chartRef.current?.timeScale().fitContent();
  }, []);

  const handleGoToLive = useCallback(() => {
    chartRef.current?.timeScale().scrollToRealTime();
  }, []);

  // Coordinate converter for DrawingOverlay
  const coordConverter: CoordConverter = useMemo(
    () => ({
      width: dimensions.width,
      height: dimensions.height,
      toPixel: (pt: DrawingPoint) => {
        const chart = chartRef.current;
        const series = seriesRef.current;
        if (!chart || !series) return null;
        const x = chart.timeScale().timeToCoordinate(pt.time as Time);
        const y = series.priceToCoordinate(pt.price);
        if (x === null || y === null) return null;
        return { x, y };
      },
      toChartPoint: (x: number, y: number) => {
        const chart = chartRef.current;
        const series = seriesRef.current;
        if (!chart || !series) return null;
        const time = chart.timeScale().coordinateToTime(x);
        const price = series.coordinateToPrice(y);
        if (time === null || price === null || typeof time !== 'number') return null;
        return { time, price };
      },
    }),
    [dimensions]
  );

  const showNoDataOverlay =
    !isLoadingCandles && !isSelectingAsset && (!chartAvailable || candles.length === 0);

  return (
    <section
      aria-label="Advanced Trading Chart"
      className={`feature-card-surface flex flex-col gap-3 rounded-2xl p-4 ${
        isFullscreen ? 'fixed inset-2 z-50 bg-[#05020E]/98' : 'h-full'
      }`}
    >
      <ChartHeader
        asset={asset}
        currentPrice={currentPrice}
        priceChange={priceChange}
        priceChangePercent={priceChangePercent}
        chartType={chartType}
        timeframe={timeframe}
        isSelectingAsset={isSelectingAsset}
        wsConnected={wsConnected}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />

      <ChartToolbar
        chartType={chartType}
        onChartTypeChange={setChartType}
        timeframe={timeframe}
        supportedTimeframes={supportedTimeframes}
        onTimeframeChange={onTimeframeChange}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
        onGoToLive={handleGoToLive}
        showDrawingToolbar={!drawingToolbarCollapsed}
        onToggleDrawingToolbar={() => setDrawingToolbarCollapsed((c) => !c)}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
        candleSpacing={candleSpacing}
        onCandleSpacingChange={setCandleSpacing}
        lineWidth={lineWidth}
        onLineWidthChange={setLineWidth}
        areaOpacity={areaOpacity}
        onAreaOpacityChange={setAreaOpacity}
      />

      {/* Crosshair OHLC Inspection Bar */}
      <div
        data-testid="crosshair-readout"
        className="flex flex-wrap items-center gap-3 rounded-lg border border-white/5 bg-[#0B0518]/70 px-3 py-1.5 text-[11px] text-[#C9B8E8]"
      >
        {crosshair ? (
          <>
            <span>
              Time:{' '}
              <strong className="text-white">
                {crosshair.time
                  ? new Date(crosshair.time * 1000).toISOString().replace('T', ' ').slice(0, 16)
                  : '—'}
              </strong>
            </span>
            {crosshair.open !== null && (
              <span>
                O: <strong className="text-white">{crosshair.open}</strong>
              </span>
            )}
            {crosshair.high !== null && (
              <span>
                H: <strong className="text-emerald-400">{crosshair.high}</strong>
              </span>
            )}
            {crosshair.low !== null && (
              <span>
                L: <strong className="text-rose-400">{crosshair.low}</strong>
              </span>
            )}
            {crosshair.close !== null && (
              <span>
                C: <strong className="text-white">{crosshair.close}</strong>
              </span>
            )}
            {crosshair.cursorPrice !== null && (
              <span>
                Cursor: <strong className="text-[#D79EFF]">{crosshair.cursorPrice.toFixed(4)}</strong>
              </span>
            )}
          </>
        ) : (
          <span className="text-[#8E7AB5]">
            Hover over chart to inspect timestamp, OHLC, and price coordinates
          </span>
        )}
      </div>

      {/* Left-Side Collapsible Drawing Toolbar + Main Chart Canvas */}
      <div
        className={`flex w-full overflow-hidden rounded-xl border border-[#9B46FF]/25 bg-[#070312] ${
          isFullscreen ? 'min-h-[460px] flex-1' : 'h-[430px]'
        }`}
      >
        <DrawingToolbar
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          selectedDrawingId={selectedDrawingId}
          onRemoveSelected={() => {
            if (selectedDrawingId) {
              onDeleteDrawing(selectedDrawingId);
              setSelectedDrawingId(null);
            }
          }}
          onClearAll={() => {
            onClearDrawings();
            setSelectedDrawingId(null);
          }}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
          drawingCount={drawings.length}
          collapsed={drawingToolbarCollapsed}
          onToggleCollapse={() => setDrawingToolbarCollapsed((c) => !c)}
        />

        <div className="relative flex-1 overflow-hidden">
          <div ref={containerRef} className="h-full w-full" />

          {chartAvailable && candles.length > 0 && (
            <DrawingOverlay
              drawings={drawings}
              activeTool={activeTool}
              selectedDrawingId={selectedDrawingId}
              onSelectDrawing={setSelectedDrawingId}
              onCreateDrawing={onCreateDrawing}
              onUpdateDrawing={onUpdateDrawing}
              coordConverter={coordConverter}
            />
          )}

          {(isLoadingCandles || isSelectingAsset) && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#070312]/80 backdrop-blur-sm">
              <Loader2 className="h-8 w-8 animate-spin text-[#B44CFF]" />
              <p className="mt-2.5 text-xs font-semibold tracking-wider text-white uppercase">
                Loading {asset?.symbol ?? 'Market'} ({timeframe}) Candles...
              </p>
            </div>
          )}

          {showNoDataOverlay && (
            <div
              data-testid="no-candle-data"
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#070312]/90 px-4 text-center"
            >
              <AlertCircle className="h-9 w-9 text-amber-300" />
              <p className="font-display mt-2.5 text-sm font-bold tracking-wider text-white uppercase">
                No Candle Data Available
              </p>
              <p className="mt-1 max-w-md text-xs text-[#C9B8E8]">
                {candleError ||
                  chartStatusReason ||
                  'No historical or live candle feed is currently available for this asset.'}
              </p>
              <button
                type="button"
                onClick={onRetryCandles}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#8B20FF]/35"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
