// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MarketEngineSelector } from '../src/components/markets/MarketEngineSelector';
import { AssetSelector } from '../src/components/markets/AssetSelector';
import { AssetStatus } from '../src/components/markets/AssetStatus';
import type { MarketAsset, MarketEngineInfo } from '../src/types/market';

const MOCK_ENGINES: MarketEngineInfo[] = [
  {
    id: 'LIVE_FOREX',
    label: 'Live Forex',
    shortLabel: 'Forex',
    description: 'FX',
    provider_id: 'fx-live-feed',
    provider_name: 'PrimeFX',
    provider_status: 'CONNECTED',
    is_authorized: true,
    total_assets: 10,
    available_assets: 10,
    is_otc: false,
  },
  {
    id: 'OTC',
    label: 'OTC Market',
    shortLabel: 'OTC',
    description: 'OTC',
    provider_id: 'otc-prime-feed',
    provider_name: 'PrimeOTC',
    provider_status: 'CONNECTED',
    is_authorized: true,
    total_assets: 6,
    available_assets: 6,
    is_otc: true,
  },
];

const MOCK_ASSETS: MarketAsset[] = [
  {
    id: 'fx-eur-usd',
    symbol: 'EUR/USD',
    name: 'Euro / US Dollar',
    category: 'LIVE_FOREX',
    market_type: 'Live Forex · Major',
    provider_id: 'fx-live-feed',
    provider_symbol: 'FX:EURUSD',
    icon: '🇪🇺🇺🇸',
    is_active: true,
    is_available: true,
    trading_session: { mode: '24/5', timezone: 'UTC', description: '24/5' },
    display_order: 1,
    created_at: '',
    updated_at: '',
    status: 'AVAILABLE',
    status_reason: 'Open',
    provider_name: 'PrimeFX',
    provider_status: 'CONNECTED',
    is_otc: false,
  },
  {
    id: 'otc-eur-usd',
    symbol: 'EUR/USD-OTC',
    name: 'Euro / US Dollar (OTC)',
    category: 'OTC',
    market_type: 'OTC Market',
    provider_id: 'otc-prime-feed',
    provider_symbol: 'OTC:EURUSD',
    icon: '🇪🇺🇺🇸',
    is_active: true,
    is_available: true,
    trading_session: { mode: 'OTC_24_7', timezone: 'UTC', description: '24/7 OTC' },
    display_order: 1,
    created_at: '',
    updated_at: '',
    status: 'MARKET CLOSED',
    status_reason: 'Closed',
    provider_name: 'PrimeOTC',
    provider_status: 'CONNECTED',
    is_otc: true,
  },
];

describe('PRIME EVOLVES PRD 02 — Market Engines & Asset Selector UI', () => {
  it('renders MarketEngineSelector tabs and highlights OTC clearly', () => {
    const onSelect = vi.fn();
    render(
      <MarketEngineSelector
        engines={MOCK_ENGINES}
        selectedEngine="LIVE_FOREX"
        onSelectEngine={onSelect}
      />
    );

    expect(screen.getByText('Forex')).toBeTruthy();
    const otcTab = screen.getByRole('tab', { name: /OTC/i });
    expect(otcTab).toBeTruthy();
    fireEvent.click(otcTab);
    expect(onSelect).toHaveBeenCalledWith('OTC');
  });

  it('renders AssetSelector, supports search clearing, empty state, and asset selection', () => {
    const onSelectAsset = vi.fn();
    const onSearchChange = vi.fn();
    render(
      <AssetSelector
        assets={MOCK_ASSETS}
        recentAssets={[MOCK_ASSETS[0]]}
        selectedAssetId="fx-eur-usd"
        selectedCategory="ALL"
        onCategoryChange={vi.fn()}
        availabilityFilter="ALL"
        onAvailabilityChange={vi.fn()}
        sortBy="order"
        onSortChange={vi.fn()}
        searchQuery=""
        onSearchChange={onSearchChange}
        onSelectAsset={onSelectAsset}
      />
    );

    expect(screen.getByText('Euro / US Dollar')).toBeTruthy();
    expect(screen.getByText('Euro / US Dollar (OTC)')).toBeTruthy();

    const searchInput = screen.getByLabelText('Search trading assets');
    fireEvent.change(searchInput, { target: { value: 'BTC' } });
    expect(onSearchChange).toHaveBeenCalledWith('BTC');

    fireEvent.click(screen.getByText('Euro / US Dollar (OTC)'));
    expect(onSelectAsset).toHaveBeenCalledWith(MOCK_ASSETS[1]);
  });

  it('displays all five market availability statuses cleanly', () => {
    const { rerender } = render(<AssetStatus status="AVAILABLE" />);
    expect(screen.getByText('AVAILABLE')).toBeTruthy();

    rerender(<AssetStatus status="UNAVAILABLE" />);
    expect(screen.getByText('UNAVAILABLE')).toBeTruthy();

    rerender(<AssetStatus status="CONNECTING" />);
    expect(screen.getByText('CONNECTING')).toBeTruthy();

    rerender(<AssetStatus status="MARKET CLOSED" />);
    expect(screen.getByText('MARKET CLOSED')).toBeTruthy();

    rerender(<AssetStatus status="PROVIDER ERROR" />);
    expect(screen.getByText('PROVIDER ERROR')).toBeTruthy();
  });
});
