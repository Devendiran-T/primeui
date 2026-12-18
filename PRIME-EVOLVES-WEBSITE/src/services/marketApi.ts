import type {
  AssetSortOption,
  AvailabilityFilter,
  CandleResponse,
  ChartDrawing,
  DrawingPoint,
  DrawingStyle,
  DrawingToolType,
  MarketAsset,
  MarketCategory,
  MarketEngineInfo,
  MarketProviderInfo,
  SelectAssetResponse,
} from '../types/market';

const API_BASE = '/api/v1/markets';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message =
      typeof body?.error === 'string'
        ? body.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const marketApi = {
  async getEngines(): Promise<MarketEngineInfo[]> {
    const data = await fetchJson<{ engines: MarketEngineInfo[] }>(`${API_BASE}/engines`);
    return data.engines;
  },

  async getAssets(params?: {
    category?: MarketCategory | 'ALL';
    availability?: AvailabilityFilter;
    sort?: AssetSortOption;
    q?: string;
  }): Promise<MarketAsset[]> {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.availability) search.set('availability', params.availability);
    if (params?.sort) search.set('sort', params.sort);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    const data = await fetchJson<{ assets: MarketAsset[] }>(
      `${API_BASE}/assets${qs ? `?${qs}` : ''}`
    );
    return data.assets;
  },

  async searchAssets(q: string, category: MarketCategory | 'ALL' = 'ALL'): Promise<MarketAsset[]> {
    const search = new URLSearchParams({ q, category });
    const data = await fetchJson<{ assets: MarketAsset[] }>(
      `${API_BASE}/assets/search?${search.toString()}`
    );
    return data.assets;
  },

  async getProvidersStatus(): Promise<MarketProviderInfo[]> {
    const data = await fetchJson<{ providers: MarketProviderInfo[] }>(
      `${API_BASE}/providers/status`
    );
    return data.providers;
  },

  async getRecentlySelected(limit = 10): Promise<MarketAsset[]> {
    const data = await fetchJson<{ assets: MarketAsset[] }>(
      `${API_BASE}/recently-selected?limit=${limit}`
    );
    return data.assets;
  },

  async selectAsset(assetId: string): Promise<SelectAssetResponse> {
    return fetchJson<SelectAssetResponse>(`${API_BASE}/assets/select`, {
      method: 'POST',
      body: JSON.stringify({ asset_id: assetId }),
    });
  },

  async getCandles(
    assetId: string,
    timeframe: string,
    options?: { limit?: number; before?: number }
  ): Promise<CandleResponse> {
    const search = new URLSearchParams({
      asset_id: assetId,
      timeframe,
    });
    if (options?.limit) search.set('limit', String(options.limit));
    if (options?.before) search.set('before', String(options.before));
    return fetchJson<CandleResponse>(`${API_BASE}/candles?${search.toString()}`);
  },

  async getHistory(
    assetId: string,
    timeframe: string,
    before: number,
    limit = 150
  ): Promise<CandleResponse> {
    const search = new URLSearchParams({
      asset_id: assetId,
      timeframe,
      before: String(before),
      limit: String(limit),
    });
    return fetchJson<CandleResponse>(`${API_BASE}/history?${search.toString()}`);
  },

  async getDrawings(assetId: string): Promise<ChartDrawing[]> {
    const data = await fetchJson<{ drawings: ChartDrawing[] }>(
      `${API_BASE}/drawings?asset_id=${encodeURIComponent(assetId)}`
    );
    return data.drawings;
  },

  async createDrawing(payload: {
    id?: string;
    asset_id: string;
    timeframe: string;
    tool_type: DrawingToolType;
    points: DrawingPoint[];
    style?: DrawingStyle;
    text?: string | null;
  }): Promise<ChartDrawing> {
    const data = await fetchJson<{ drawing: ChartDrawing }>(`${API_BASE}/drawings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.drawing;
  },

  async updateDrawing(
    drawingId: string,
    updates: { points?: DrawingPoint[]; style?: DrawingStyle; text?: string | null }
  ): Promise<ChartDrawing> {
    const data = await fetchJson<{ drawing: ChartDrawing }>(
      `${API_BASE}/drawings/${encodeURIComponent(drawingId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(updates),
      }
    );
    return data.drawing;
  },

  async deleteDrawing(drawingId: string): Promise<void> {
    await fetchJson<{ deleted: boolean }>(
      `${API_BASE}/drawings/${encodeURIComponent(drawingId)}`,
      { method: 'DELETE' }
    );
  },

  async clearDrawings(assetId: string): Promise<void> {
    await fetchJson<{ cleared: number }>(
      `${API_BASE}/drawings?asset_id=${encodeURIComponent(assetId)}`,
      { method: 'DELETE' }
    );
  },
};
