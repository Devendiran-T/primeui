// @vitest-environment jsdom
import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from '../src/pages/HomePage';
import { AuthProvider } from '../src/context/AuthContext';

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
  }
});

vi.mock('../src/components/landing/EarthHorizon', () => ({
  EarthHorizon: () => <div data-testid="mock-earth-horizon" />,
}));

vi.mock('../src/components/landing/CamelWalker', () => ({
  CamelWalker: () => <div data-testid="mock-camel-walker" />,
}));

vi.mock('../src/services/authApi', () => ({
  authApi: {
    me: vi.fn().mockResolvedValue(null),
    logout: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../src/services/assistantApi', () => ({
  assistantApi: {
    chat: vi.fn().mockResolvedValue({
      reply: 'In binary trading, CALL predicts price above entry at expiry.',
      mode: 'knowledge_base',
      liveAiConfigured: false,
      sources: ['Binary Trading Academy'],
    }),
    getPublicBrokers: vi.fn().mockResolvedValue([]),
  },
}));

describe('PRIME EVOLVES — Markets Page Sections & Broker Placeholders', () => {
  it('renders the initial four feature cards, interactive Prime Assistant, and four broker slots', async () => {
    render(
      <MemoryRouter initialEntries={['/markets']}>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('AI Analysis')).toBeTruthy();
    expect(screen.getByText('Voice Assistant')).toBeTruthy();
    expect(screen.getByText('Engines & Pairs')).toBeTruthy();
    expect(screen.getByText('Academy')).toBeTruthy();

    expect(screen.getByText('PRIME ASSISTANT')).toBeTruthy();
    const searchInput = screen.getByPlaceholderText(
      'Ask Prime Assistant about brokers, markets or trading...'
    ) as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    fireEvent.change(searchInput, { target: { value: 'Explain CALL and PUT' } });
    fireEvent.submit(searchInput.closest('form')!);

    await waitFor(() => {
      expect(
        screen.getByText(/In binary trading, CALL predicts price above entry at expiry\./i)
      ).toBeTruthy();
    });

    expect(screen.getByText('BROKER 01')).toBeTruthy();
    expect(screen.getByText('BROKER 02')).toBeTruthy();
    expect(screen.getByText('BROKER 03')).toBeTruthy();
    expect(screen.getByText('BROKER 04')).toBeTruthy();

    expect(screen.getByText('Join Our Official Community')).toBeTruthy();
    expect(
      screen.getByText(
        /Connect with the PRIME EVOLVES community, explore binary trading insights, share market analysis, and grow together with fellow traders\./i
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Join Community/i })).toBeTruthy();
  }, 15000);
});
