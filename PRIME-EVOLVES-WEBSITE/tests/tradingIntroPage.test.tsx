// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TradingPage } from '../src/pages/TradingPage';

beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

describe('PRIME EVOLVES — Trading Introduction Page', () => {
  it('renders hero, binary options, glossary, FAQ, and final CTA without terminal controls', () => {
    render(
      <MemoryRouter>
        <TradingPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/UNDERSTANDING THE/i)).toBeTruthy();
    expect(screen.getByText(/WORLD OF TRADING/i)).toBeTruthy();
    expect(screen.getByText('WHAT ARE BINARY OPTIONS?')).toBeTruthy();
    expect(screen.getByText('KNOWLEDGE IS THE FIRST STEP')).toBeTruthy();

    // Ensure trading terminal controls are NOT rendered on this educational page
    expect(screen.queryByLabelText('Market Engines')).toBeNull();
    expect(screen.queryByLabelText('Asset Selector')).toBeNull();
    expect(screen.queryByLabelText('Advanced Trading Chart')).toBeNull();
  });

  it('filters glossary terminology and toggles FAQ items interactively', () => {
    render(
      <MemoryRouter>
        <TradingPage />
      </MemoryRouter>
    );

    const glossaryInput = screen.getByLabelText('Filter trading terminology');
    fireEvent.change(glossaryInput, { target: { value: 'Candlestick' } });
    expect(screen.getByText('Candlestick')).toBeTruthy();
    expect(screen.queryByText('Currency Pair')).toBeNull();

    const faqBtn = screen.getByText('3. What is binary options trading?');
    fireEvent.click(faqBtn);
    expect(screen.getByText(/fixed-outcome contracts/i)).toBeTruthy();
  });
});
