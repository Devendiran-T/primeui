// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlatformPage } from '../src/pages/PlatformPage';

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

describe('PRIME EVOLVES — Platform Page', () => {
  it('renders all key platform headings and security design-principle labels', () => {
    render(
      <MemoryRouter>
        <PlatformPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/THE FUTURE OF/i)).toBeTruthy();
    expect(screen.getByText('ONE ECOSYSTEM. MULTIPLE POSSIBILITIES.')).toBeTruthy();
    expect(screen.getByText('EXPLORE GLOBAL MARKETS')).toBeTruthy();
    expect(screen.getByText('INTELLIGENCE MEETS MARKET ANALYSIS')).toBeTruthy();
    expect(screen.getByText('BUILT AROUND MODERN TECHNOLOGY')).toBeTruthy();
    expect(screen.getByText('DESIGNED FOR A SEAMLESS EXPERIENCE')).toBeTruthy();
    expect(screen.getByText('SECURITY. TRANSPARENCY. CONTROL.')).toBeTruthy();
    expect(screen.getByText('EXPERIENCE A NEW PERSPECTIVE ON TRADING')).toBeTruthy();

    expect(screen.getAllByText('Planned Capability').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Platform Design Principle').length).toBeGreaterThanOrEqual(1);
  });

  it('supports interactive Learn More cards and FAQ accordion', () => {
    render(
      <MemoryRouter>
        <PlatformPage />
      </MemoryRouter>
    );

    const learnMoreButtons = screen.getAllByText('Learn More');
    fireEvent.click(learnMoreButtons[0]);
    expect(screen.getByText(/Browse structured categories across Forex/i)).toBeTruthy();

    const riskFaq = screen.getByText('7. Is trading risk-free?');
    fireEvent.click(riskFaq);
    expect(screen.getByText(/Financial trading involves significant risk/i)).toBeTruthy();
  });
});
