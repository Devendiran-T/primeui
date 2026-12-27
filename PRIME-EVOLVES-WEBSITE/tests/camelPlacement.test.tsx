// @vitest-environment jsdom
import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FeatureCards } from '../src/components/landing/FeatureCards';
import { BrokerSection } from '../src/components/landing/BrokerSection';
import { EarthParallax } from '../src/components/landing/EarthParallax';
import { CamelWalker } from '../src/components/landing/CamelWalker';

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
  }
});

describe('PRIME EVOLVES — Scroll-Based Camel Sequence', () => {
  it('keeps sequence inactive at scrollY=0, activates rider fall and camel walk on scroll, and resets at top', () => {
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    let currentScrollY = 0;
    Object.defineProperty(window, 'scrollY', {
      get: () => currentScrollY,
      configurable: true,
    });

    const { container } = render(
      <MemoryRouter>
        <EarthParallax>
          <CamelWalker />
        </EarthParallax>
        <FeatureCards />
        <BrokerSection />
      </MemoryRouter>
    );

    const heroLogo = screen.getByAltText('PRIME EVOLVES') as HTMLImageElement;
    expect(heroLogo.getAttribute('src')).toBe('/assets/logo/camel-body-only.png');

    const walkers = container.querySelectorAll('[data-testid="earth-camel-walker"]');
    expect(walkers).toHaveLength(1);
    const walker = walkers[0] as HTMLElement;
    const rider = container.querySelector('[data-testid="camel-sequence-rider"]') as HTMLElement;
    const camelMover = container.querySelector('[data-testid="camel-sequence-walker"]') as HTMLElement;

    expect(walker.className).toContain('opacity-0');
    expect(rider).not.toBeNull();
    expect(camelMover).not.toBeNull();

    // Start scrolling -> triggers sequence & falling rider
    currentScrollY = 120;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(walker.className).toContain('opacity-100');
    expect(rider.style.opacity).toBe('1');

    // Scroll further down -> rider lands & camel enters from left
    currentScrollY = 260;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(camelMover.style.opacity).toBe('1');

    // Scroll back to top -> resets sequence cleanly
    currentScrollY = 0;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(walker.className).toContain('opacity-0');
  });
});
