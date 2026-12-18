// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from '../src/pages/HomePage';
import { AuthProvider } from '../src/context/AuthContext';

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

describe('PRIME EVOLVES PRD 04 — Markets Scroll Transformation & Broker Selection', () => {
  it('renders the initial four feature cards, Prime Assistant search bar, and four broker placeholders', () => {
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
    expect(
      screen.getByText(/Prime Assistant AI backend is not connected yet/i)
    ).toBeTruthy();

    expect(screen.getByText('BROKER 01')).toBeTruthy();
    expect(screen.getByText('BROKER 02')).toBeTruthy();
    expect(screen.getByText('BROKER 03')).toBeTruthy();
    expect(screen.getByText('BROKER 04')).toBeTruthy();
  });
});
