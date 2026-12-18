import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marketApi } from '../services/marketApi';
import type {
  AssetSortOption,
  AvailabilityFilter,
  CandlePoint,
  ChartDrawing,
  DrawingPoint,
  DrawingToolType,
  MarketAsset,
  MarketCategory,
  MarketEngineInfo,
  MarketProviderInfo,
  ProviderFetchResult,
} from '../types/market';

const CATEGORY_ORDER: Record<MarketCategory, number> = {
  LIVE_FOREX: 1,
  OTC: 2,
  CRYPTO: 3,
  COMMODITIES: 4,
  STOCKS: 5,
  INDICES: 6,
};

export function useMarketTerminal() {
  const [engines, setEngines] = useState<MarketEngineInfo[]>([]);
  const [allAssets, setAllAssets] = useState<MarketAsset[]>([]);
  const [providers, setProviders] = useState<MarketProviderInfo[]>([]);
  const [recentAssets, setRecentAssets] = useState<MarketAsset[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<MarketCategory | 'ALL'>('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('ALL');
  const [sortBy, setSortBy] = useState<AssetSortOption>('order');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedAsset, setSelectedAsset] = useState<MarketAsset | null>(null);
  const [providerData, setProviderData] = useState<ProviderFetchResult | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('15m');

  // Chart & Candle state
  const [candles, setCandles] = useState<CandlePoint[]>([]);
  const [latestCandle, setLatestCandle] = useState<CandlePoint | null>(null);
  const [chartAvailable, setChartAvailable] = useState(false);
  const [chartStatusReason, setChartStatusReason] = useState('');
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<number | null>(null);
  const [priceChangePercent, setPriceChangePercent] = useState<number | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [isLoadingCandles, setIsLoadingCandles] = useState(false);
  const [candleError, setCandleError] = useState<string | null>(null);

  // Drawings + Undo/Redo stacks
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [undoStack, setUndoStack] = useState<ChartDrawing[][]>([]);
  const [redoStack, setRedoStack] = useState<ChartDrawing[][]>([]);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSelectingAsset, setIsSelectingAsset] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const selectedAssetRef = useRef<MarketAsset | null>(null);
  const selectedTimeframeRef = useRef<string>('15m');

  useEffect(() => {
    selectedAssetRef.current = selectedAsset;
    selectedTimeframeRef.current = selectedTimeframe;
  }, [selectedAsset, selectedTimeframe]);

  const loadMarketData = useCallback(async () => {
    try {
      const [enginesRes, assetsRes, providersRes, recentRes] = await Promise.all([
        marketApi.getEngines(),
        marketApi.getAssets(),
        marketApi.getProvidersStatus(),
        marketApi.getRecentlySelected(),
      ]);

      setEngines(enginesRes);
      setAllAssets(assetsRes);
      setProviders(providersRes);
      setRecentAssets(recentRes);
    } catch (err) {
      setSelectionError(
        err instanceof Error ? err.message : 'Unable to connect to Market Engines API.'
      );
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMarketData();
  }, [loadMarketData]);

  // WebSocket subscription for provider updates & live candle streaming
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closedByUnmount = false;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/markets`;
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        if (selectedAssetRef.current) {
          ws?.send(
            JSON.stringify({
              type: 'SUBSCRIBE_CHART',
              assetId: selectedAssetRef.current.id,
              timeframe: selectedTimeframeRef.current,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.providers) setProviders(payload.providers);
          if (payload.engines) setEngines(payload.engines);
          if (payload.type === 'PROVIDER_STATUS_UPDATE') {
            void marketApi.getAssets().then(setAllAssets).catch(() => {});
          }
          if (
            payload.type === 'CANDLE_UPDATE' &&
            payload.assetId === selectedAssetRef.current?.id &&
            payload.timeframe === selectedTimeframeRef.current &&
            payload.candle
          ) {
            setLatestCandle(payload.candle);
            if (typeof payload.currentPrice === 'number') setCurrentPrice(payload.currentPrice);
            if (typeof payload.priceChange === 'number') setPriceChange(payload.priceChange);
            if (typeof payload.priceChangePercent === 'number') {
              setPriceChangePercent(payload.priceChangePercent);
            }
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
        if (!closedByUnmount) {
          reconnectTimer = setTimeout(connect, 4000);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closedByUnmount = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'UNSUBSCRIBE_CHART' }));
      }
      ws?.close();
    };
  }, []);

  // Load candles for a given asset & timeframe
  const fetchCandlesForAsset = useCallback(async (assetId: string, tf: string) => {
    setIsLoadingCandles(true);
    setCandleError(null);
    setLatestCandle(null);

    try {
      const res = await marketApi.getCandles(assetId, tf);
      setCandles(res.candles);
      setChartAvailable(res.available);
      setChartStatusReason(res.reason);
      setCurrentPrice(res.currentPrice);
      setPriceChange(res.priceChange);
      setPriceChangePercent(res.priceChangePercent);
      setHasMoreHistory(res.hasMoreHistory);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'SUBSCRIBE_CHART',
            assetId,
            timeframe: tf,
          })
        );
      }
    } catch (err) {
      setCandles([]);
      setChartAvailable(false);
      setCurrentPrice(null);
      setPriceChange(null);
      setPriceChangePercent(null);
      setCandleError(
        err instanceof Error ? err.message : 'Failed to load historical candles.'
      );
    } finally {
      setIsLoadingCandles(false);
    }
  }, []);

  // Load older candles when scrolling left
  const loadMoreHistory = useCallback(async () => {
    if (!selectedAsset || !hasMoreHistory || candles.length === 0 || isLoadingCandles) return;
    const earliest = candles[0].time;
    try {
      const res = await marketApi.getHistory(selectedAsset.id, selectedTimeframe, earliest);
      if (res.candles.length > 0) {
        setCandles((prev) => {
          const existingTimes = new Set(prev.map((c) => c.time));
          const older = res.candles.filter((c) => !existingTimes.has(c.time));
          return [...older, ...prev];
        });
      }
      setHasMoreHistory(res.hasMoreHistory);
    } catch {
      // Keep existing candles intact if history request fails
    }
  }, [selectedAsset, selectedTimeframe, hasMoreHistory, candles, isLoadingCandles]);

  // Load saved drawings for an asset
  const loadDrawingsForAsset = useCallback(async (assetId: string) => {
    try {
      const saved = await marketApi.getDrawings(assetId);
      setDrawings(saved);
      setUndoStack([]);
      setRedoStack([]);
    } catch {
      setDrawings([]);
    }
  }, []);

  // Select an asset without reloading the terminal
  const selectAsset = useCallback(
    async (asset: MarketAsset) => {
      setIsSelectingAsset(true);
      setSelectionError(null);
      setSelectedAsset(asset);

      try {
        const res = await marketApi.selectAsset(asset.id);
        setSelectedAsset(res.asset);
        setProviderData(res.providerData);

        const supported = res.providerData.supportedTimeframes;
        let nextTimeframe = selectedTimeframe;
        if (supported.length > 0 && !supported.includes(selectedTimeframe)) {
          nextTimeframe = supported.includes('15m') ? '15m' : supported[0];
          setSelectedTimeframe(nextTimeframe);
        }

        const [updatedRecent] = await Promise.all([
          marketApi.getRecentlySelected(),
          fetchCandlesForAsset(res.asset.id, nextTimeframe),
          loadDrawingsForAsset(res.asset.id),
        ]);

        setRecentAssets(updatedRecent);
        setAllAssets((prev) =>
          prev.map((item) => (item.id === res.asset.id ? res.asset : item))
        );
      } catch (err) {
        setSelectionError(
          err instanceof Error ? err.message : 'Failed to load asset data from provider.'
        );
        setProviderData(null);
      } finally {
        setIsSelectingAsset(false);
      }
    },
    [selectedTimeframe, fetchCandlesForAsset, loadDrawingsForAsset]
  );

  // Switch timeframe while preserving selected asset
  const changeTimeframe = useCallback(
    (tf: string) => {
      setSelectedTimeframe(tf);
      if (selectedAsset) {
        void fetchCandlesForAsset(selectedAsset.id, tf);
      }
    },
    [selectedAsset, fetchCandlesForAsset]
  );

  // Drawing CRUD + Undo/Redo
  const createDrawing = useCallback(
    async (toolType: DrawingToolType, points: DrawingPoint[], text?: string | null) => {
      if (!selectedAsset) return;
      try {
        const created = await marketApi.createDrawing({
          asset_id: selectedAsset.id,
          timeframe: selectedTimeframe,
          tool_type: toolType,
          points,
          text,
        });
        setUndoStack((prev) => [...prev, drawings]);
        setRedoStack([]);
        setDrawings((prev) => [...prev, created]);
      } catch {
        // ignore if persistence failed
      }
    },
    [selectedAsset, selectedTimeframe, drawings]
  );

  const updateDrawing = useCallback(
    async (id: string, points: DrawingPoint[]) => {
      setDrawings((prev) => prev.map((d) => (d.id === id ? { ...d, points } : d)));
      try {
        await marketApi.updateDrawing(id, { points });
      } catch {
        // ignore
      }
    },
    []
  );

  const deleteDrawing = useCallback(
    async (id: string) => {
      setUndoStack((prev) => [...prev, drawings]);
      setRedoStack([]);
      setDrawings((prev) => prev.filter((d) => d.id !== id));
      try {
        await marketApi.deleteDrawing(id);
      } catch {
        // ignore
      }
    },
    [drawings]
  );

  const clearDrawings = useCallback(async () => {
    if (!selectedAsset || drawings.length === 0) return;
    setUndoStack((prev) => [...prev, drawings]);
    setRedoStack([]);
    setDrawings([]);
    try {
      await marketApi.clearDrawings(selectedAsset.id);
    } catch {
      // ignore
    }
  }, [selectedAsset, drawings]);

  const undoDrawing = useCallback(async () => {
    if (undoStack.length === 0 || !selectedAsset) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, drawings]);
    setUndoStack((u) => u.slice(0, -1));
    setDrawings(previous);

    await marketApi.clearDrawings(selectedAsset.id).catch(() => {});
    for (const d of previous) {
      await marketApi
        .createDrawing({
          id: d.id,
          asset_id: d.asset_id,
          timeframe: d.timeframe,
          tool_type: d.tool_type,
          points: d.points,
          style: d.style,
          text: d.text,
        })
        .catch(() => {});
    }
  }, [undoStack, drawings, selectedAsset]);

  const redoDrawing = useCallback(async () => {
    if (redoStack.length === 0 || !selectedAsset) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, drawings]);
    setRedoStack((r) => r.slice(0, -1));
    setDrawings(next);

    await marketApi.clearDrawings(selectedAsset.id).catch(() => {});
    for (const d of next) {
      await marketApi
        .createDrawing({
          id: d.id,
          asset_id: d.asset_id,
          timeframe: d.timeframe,
          tool_type: d.tool_type,
          points: d.points,
          style: d.style,
          text: d.text,
        })
        .catch(() => {});
    }
  }, [redoStack, drawings, selectedAsset]);

  // Auto-select first available Crypto (live candles) or available asset on initial load
  useEffect(() => {
    if (!isInitialLoading && !selectedAsset && allAssets.length > 0) {
      const initial =
        recentAssets[0] ??
        allAssets.find((a) => a.id === 'crypto-btc-usd' && a.status === 'AVAILABLE') ??
        allAssets.find((a) => a.status === 'AVAILABLE') ??
        allAssets[0];
      if (initial) {
        void selectAsset(initial);
      }
    }
  }, [isInitialLoading, selectedAsset, allAssets, recentAssets, selectAsset]);

  // Real-time client-side filtering & sorting
  const filteredAssets = useMemo(() => {
    let list = [...allAssets];

    if (selectedCategory !== 'ALL') {
      list = list.filter((a) => a.category === selectedCategory);
    }

    if (searchQuery.trim().length > 0) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.symbol.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.market_type.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }

    if (availabilityFilter === 'AVAILABLE') {
      list = list.filter((a) => a.status === 'AVAILABLE');
    } else if (availabilityFilter === 'UNAVAILABLE') {
      list = list.filter((a) => a.status !== 'AVAILABLE');
    }

    if (sortBy === 'alpha') {
      list.sort((a, b) => a.symbol.localeCompare(b.symbol));
    } else if (sortBy === 'recent') {
      list.sort((a, b) => {
        const aTime = a.last_selected_at ? Date.parse(a.last_selected_at) : 0;
        const bTime = b.last_selected_at ? Date.parse(b.last_selected_at) : 0;
        if (bTime !== aTime) return bTime - aTime;
        return a.display_order - b.display_order;
      });
    } else if (sortBy === 'category') {
      list.sort((a, b) => {
        const diff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
        return diff !== 0 ? diff : a.symbol.localeCompare(b.symbol);
      });
    } else {
      list.sort((a, b) => {
        const diff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
        return diff !== 0 ? diff : a.display_order - b.display_order;
      });
    }

    return list;
  }, [allAssets, selectedCategory, searchQuery, availabilityFilter, sortBy]);

  return {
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
    retryCandles: () =>
      selectedAsset ? void fetchCandlesForAsset(selectedAsset.id, selectedTimeframe) : undefined,
    loadMoreHistory,
    drawings,
    createDrawing,
    updateDrawing,
    deleteDrawing,
    clearDrawings,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undoDrawing,
    redoDrawing,
    isInitialLoading,
    isSelectingAsset,
    selectionError,
    wsConnected,
    selectAsset,
  };
}
