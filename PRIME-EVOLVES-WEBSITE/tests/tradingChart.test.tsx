// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChartHeader } from '../src/components/charts/ChartHeader';
import { ChartToolbar } from '../src/components/charts/ChartToolbar';
import { DrawingToolbar } from '../src/components/charts/DrawingToolbar';
import { TradingChart } from '../src/components/charts/TradingChart';
import type { MarketAsset } from '../src/types/market';

// Mock lightweight-charts for jsdom environment (no real HTML5 canvas 2D context in jsdom)
vi.mock('lightweight-charts', () => ({
  ColorType: { Solid: 'solid' },
  CrosshairMode: { Normal: 0, Hidden: 2 },
  CandlestickSeries: 'CandlestickSeries',
  LineSeries: 'LineSeries',
  AreaSeries: 'AreaSeries',
  createChart: () => ({
    applyOptions: vi.fn(),
    addSeries: () => ({
      setData: vi.fn(),
      update: vi.fn(),
      priceToCoordinate: vi.fn(() => 100),
      coordinateToPrice: vi.fn(() => 95000),
    }),
    removeSeries: vi.fn(),
    subscribeCrosshairMove: vi.fn(),
    unsubscribeCrosshairMove: vi.fn(),
    timeScale: () => ({
      applyOptions: vi.fn(),
      fitContent: vi.fn(),
      scrollToRealTime: vi.fn(),
      getVisibleLogicalRange: vi.fn(() => ({ from: 0, to: 100 })),
      setVisibleLogicalRange: vi.fn(),
      subscribeVisibleLogicalRangeChange: vi.fn(() => () => {}),
      timeToCoordinate: vi.fn(() => 100),
      coordinateToTime: vi.fn(() => 1700000000),
    }),
    remove: vi.fn(),
  }),
}));

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const MOCK_ASSET: MarketAsset = {
  id: 'crypto-btc-usd',
  symbol: 'BTC/USD',
  name: 'Bitcoin / US Dollar',
  category: 'CRYPTO',
  market_type: 'Crypto',
  provider_id: 'crypto-exchange-feed',
  provider_symbol: 'CRYPTO:BTCUSD',
  icon: '₿',
  is_active: true,
  is_available: true,
  trading_session: { mode: '24/7', timezone: 'UTC', description: '24/7' },
  display_order: 1,
  created_at: '',
  updated_at: '',
  status: 'AVAILABLE',
  status_reason: '24/7',
  provider_name: 'PrimeCrypto Aggregator',
  provider_status: 'CONNECTED',
  is_otc: false,
};

describe('PRIME EVOLVES PRD 03 — Advanced Trading Charts UI', () => {
  it('renders ChartHeader with asset, current price, change, chart type, timeframe, and fullscreen toggle', () => {
    const onToggleFullscreen = vi.fn();
    render(
      <ChartHeader
        asset={MOCK_ASSET}
        currentPrice={95420.5}
        priceChange={1240.25}
        priceChangePercent={1.32}
        chartType="candlestick"
        timeframe="15m"
        isSelectingAsset={false}
        wsConnected={true}
        isFullscreen={false}
        onToggleFullscreen={onToggleFullscreen}
      />
    );

    expect(screen.getByText('BTC/USD')).toBeTruthy();
    expect(screen.getByTestId('chart-current-price').textContent).toContain('95,420.50');
    expect(screen.getByTestId('chart-price-change').textContent).toContain('+1.32%');

    fireEvent.click(screen.getByLabelText('Enter full-screen chart'));
    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);
  });

  it('switches chart types (Candles, Line, Area), timeframes, and shortcuts in ChartToolbar', () => {
    const onChartTypeChange = vi.fn();
    const onTimeframeChange = vi.fn();
    const onZoomIn = vi.fn();
    const onToggleDrawingToolbar = vi.fn();

    render(
      <ChartToolbar
        chartType="candlestick"
        onChartTypeChange={onChartTypeChange}
        timeframe="15m"
        supportedTimeframes={['1m', '5m', '15m', '1H', '1D']}
        onTimeframeChange={onTimeframeChange}
        onZoomIn={onZoomIn}
        onZoomOut={vi.fn()}
        onResetZoom={vi.fn()}
        onGoToLive={vi.fn()}
        showDrawingToolbar={true}
        onToggleDrawingToolbar={onToggleDrawingToolbar}
        isFullscreen={false}
        onToggleFullscreen={vi.fn()}
        candleSpacing={8}
        onCandleSpacingChange={vi.fn()}
        lineWidth={2}
        onLineWidthChange={vi.fn()}
        areaOpacity={0.35}
        onAreaOpacityChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByText('Line'));
    expect(onChartTypeChange).toHaveBeenCalledWith('line');

    fireEvent.click(screen.getByText('Area'));
    expect(onChartTypeChange).toHaveBeenCalledWith('area');

    fireEvent.click(screen.getByText('1H'));
    expect(onTimeframeChange).toHaveBeenCalledWith('1H');

    fireEvent.click(screen.getByLabelText('Zoom in'));
    expect(onZoomIn).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Toggle drawing tools'));
    expect(onToggleDrawingToolbar).toHaveBeenCalledTimes(1);

    expect(screen.getByLabelText('Indicators shortcut')).toBeTruthy();
    expect(screen.getByLabelText('Full-screen mode')).toBeTruthy();
  });

  it('renders all 14 drawing tools/actions and supports collapsing left-side DrawingToolbar', () => {
    const onSelectTool = vi.fn();
    const onToggleCollapse = vi.fn();
    render(
      <DrawingToolbar
        activeTool={null}
        onSelectTool={onSelectTool}
        selectedDrawingId={null}
        onRemoveSelected={vi.fn()}
        onClearAll={vi.fn()}
        canUndo={true}
        canRedo={false}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        drawingCount={2}
        collapsed={false}
        onToggleCollapse={onToggleCollapse}
      />
    );

    expect(screen.getByLabelText('Cursor')).toBeTruthy();
    expect(screen.getByLabelText('Crosshair')).toBeTruthy();
    expect(screen.getByLabelText('Trend Line')).toBeTruthy();
    expect(screen.getByLabelText('Horizontal Line')).toBeTruthy();
    expect(screen.getByLabelText('Vertical Line')).toBeTruthy();
    expect(screen.getByLabelText('Ray')).toBeTruthy();
    expect(screen.getByLabelText('Rectangle')).toBeTruthy();
    expect(screen.getByLabelText('Fibonacci Retracement')).toBeTruthy();
    expect(screen.getByLabelText('Text Annotation')).toBeTruthy();
    expect(screen.getByLabelText('Brush')).toBeTruthy();
    expect(screen.getByLabelText('Undo')).toBeTruthy();
    expect(screen.getByLabelText('Redo')).toBeTruthy();
    expect(screen.getByLabelText('Delete Selected')).toBeTruthy();
    expect(screen.getByLabelText('Clear Drawings')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Trend Line'));
    expect(onSelectTool).toHaveBeenCalledWith('trend_line');

    fireEvent.click(screen.getByLabelText('Collapse drawing toolbar'));
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('displays "No Candle Data Available" and Retry button when chart data is unavailable', () => {
    const onRetry = vi.fn();
    render(
      <TradingChart
        asset={MOCK_ASSET}
        candles={[]}
        latestCandle={null}
        chartAvailable={false}
        chartStatusReason="No Candle Data Available"
        currentPrice={null}
        priceChange={null}
        priceChangePercent={null}
        timeframe="15m"
        supportedTimeframes={['1m', '5m', '15m', '1H']}
        onTimeframeChange={vi.fn()}
        isLoadingCandles={false}
        isSelectingAsset={false}
        candleError={null}
        onRetryCandles={onRetry}
        onLoadMoreHistory={vi.fn()}
        wsConnected={true}
        isFullscreen={false}
        onToggleFullscreen={vi.fn()}
        drawings={[]}
        onCreateDrawing={vi.fn()}
        onUpdateDrawing={vi.fn()}
        onDeleteDrawing={vi.fn()}
        onClearDrawings={vi.fn()}
        canUndo={false}
        canRedo={false}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
      />
    );

    expect(screen.getByTestId('no-candle-data')).toBeTruthy();
    expect(screen.getAllByText('No Candle Data Available').length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByText('Retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
