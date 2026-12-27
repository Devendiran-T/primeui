// @vitest-environment jsdom
import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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

describe('PRIME EVOLVES — Markets Page Sections & Broker Placeholders', () => {
  it('renders the initial four feature cards, Prime Assistant search bar, and four broker placeholders', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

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

    fireEvent.change(searchInput, { target: { value: 'Compare broker spreads' } });
    fireEvent.submit(searchInput.closest('form')!);
    expect(alertSpy).toHaveBeenCalledWith(
      expect.stringContaining('Prime Assistant AI backend is not connected yet.')
    );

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

    alertSpy.mockRestore();
  });
});
