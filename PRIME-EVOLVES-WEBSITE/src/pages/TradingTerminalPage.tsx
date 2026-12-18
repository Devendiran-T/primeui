import React, { useState } from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { MarketEngineSelector } from '../components/markets/MarketEngineSelector';
import { AssetSelector } from '../components/markets/AssetSelector';
import { MarketProviderStatus } from '../components/markets/MarketProviderStatus';
import { TradingChart } from '../components/charts/TradingChart';
import { useMarketTerminal } from '../hooks/useMarketTerminal';

const FALLBACK_TIMEFRAMES = ['1m', '2m', '5m', '15m', '30m', '1H', '4H', '1D', '1W'];

export const TradingTerminalPage: React.FC = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const {
    engines,
    filteredAssets,
    providers,
    recentAssets,
    selectedCategory,
    setSelectedCategory,
    availabilityFilter,
    setAvailabilityFilter,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    selectedAsset,
    providerData,
    selectedTimeframe,
    changeTimeframe,
    candles,
    latestCandle,
    chartAvailable,
    chartStatusReason,
    currentPrice,
    priceChange,
    priceChangePercent,
    isLoadingCandles,
    candleError,
    retryCandles,
    loadMoreHistory,
    drawings,
    createDrawing,
    updateDrawing,
    deleteDrawing,
    clearDrawings,
    canUndo,
    canRedo,
    undoDrawing,
    redoDrawing,
    isInitialLoading,
    isSelectingAsset,
    selectionError,
    wsConnected,
    selectAsset,
  } = useMarketTerminal();

  const supportedTimeframes =
    providerData?.supportedTimeframes && providerData.supportedTimeframes.length > 0
      ? providerData.supportedTimeframes
      : FALLBACK_TIMEFRAMES;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      {!isFullscreen && <MarketTicker />}
      {!isFullscreen && <Navbar />}

      <main className="relative z-10 mx-auto flex w-full max-w-[1536px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        {/* Market Engine Selector Header */}
        {!isFullscreen && (
          <section
            aria-label="Market Engine Selector"
            className="feature-card-surface flex flex-col gap-3 rounded-2xl p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#B44CFF] uppercase">
                  PRIME EVOLVES · TRADING TERMINAL
                </p>
                <h1 className="font-display text-base font-bold tracking-wider text-white uppercase sm:text-lg">
                  Market Engines &amp; Advanced Charts
                </h1>
              </div>
              <span className="rounded-full border border-[#9B46FF]/40 bg-[#8B20FF]/15 px-3 py-1 text-[11px] text-[#E6DCF8]">
                6 Isolated Market Engines
              </span>
            </div>

            <MarketEngineSelector
              engines={engines}
              selectedEngine={selectedCategory}
              onSelectEngine={setSelectedCategory}
            />
          </section>
        )}

        {/* Main Terminal Split: Asset Selector (left) + Advanced Trading Chart (right) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {!isFullscreen && (
            <div className="lg:col-span-5 xl:col-span-4">
              <AssetSelector
                assets={filteredAssets}
                recentAssets={recentAssets}
                selectedAssetId={selectedAsset?.id}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                availabilityFilter={availabilityFilter}
                onAvailabilityChange={setAvailabilityFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectAsset={selectAsset}
                isLoading={isInitialLoading}
              />
            </div>
          )}

          <div className={isFullscreen ? 'col-span-12' : 'lg:col-span-7 xl:col-span-8'}>
            <TradingChart
              asset={selectedAsset}
              candles={candles}
              latestCandle={latestCandle}
              chartAvailable={chartAvailable}
              chartStatusReason={selectionError || chartStatusReason}
              currentPrice={currentPrice}
              priceChange={priceChange}
              priceChangePercent={priceChangePercent}
              timeframe={selectedTimeframe}
              supportedTimeframes={supportedTimeframes}
              onTimeframeChange={changeTimeframe}
              isLoadingCandles={isLoadingCandles}
              isSelectingAsset={isSelectingAsset}
              candleError={candleError}
              onRetryCandles={retryCandles}
              onLoadMoreHistory={loadMoreHistory}
              wsConnected={wsConnected}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen((f) => !f)}
              drawings={drawings}
              onCreateDrawing={createDrawing}
              onUpdateDrawing={updateDrawing}
              onDeleteDrawing={deleteDrawing}
              onClearDrawings={clearDrawings}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={undoDrawing}
              onRedo={redoDrawing}
            />
          </div>
        </div>

        {/* Provider Health & Connectivity Strip */}
        {!isFullscreen && (
          <MarketProviderStatus providers={providers} wsConnected={wsConnected} />
        )}
      </main>
    </div>
  );
};
