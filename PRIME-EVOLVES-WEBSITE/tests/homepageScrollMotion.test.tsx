// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Reveal } from '../src/components/common/Reveal';
import { EarthParallax } from '../src/components/landing/EarthParallax';

function mockMedia(matching: string[]) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matching.some((m) => query.includes(m)),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function mockIntersectionObserver() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Homepage scroll motion', () => {
  it('hides content until it scrolls into view, moving only the inner element', () => {
    mockMedia([]);
    mockIntersectionObserver();
    render(<Reveal className="outer">Content</Reveal>);
    const inner = screen.getByText('Content');
    expect(Number(inner.style.opacity)).toBeLessThan(0.01);
    expect(inner.style.transform).toContain('translateY(28px)');
    expect(inner.parentElement!.className).toBe('outer');
    expect(inner.parentElement!.style.transform).toBe('');
  });

  it('uses a shorter movement without scaling on mobile', () => {
    mockMedia(['max-width']);
    mockIntersectionObserver();
    render(<Reveal scale>Content</Reveal>);
    const { transform } = screen.getByText('Content').style;
    expect(transform).toContain('translateY(12px)');
    expect(transform).not.toContain('scale');
  });

  it('shows content immediately when reduced motion is requested', () => {
    mockMedia(['prefers-reduced-motion']);
    render(<Reveal>Content</Reveal>);
    expect(screen.getByText('Content').style.opacity).toBe('');
  });

  it('renders the Earth immediately and with no offset at the top of the page', () => {
    mockMedia([]);
    render(
      <EarthParallax>
        <div>Earth</div>
      </EarthParallax>
    );
    expect(screen.getByText('Earth')).toBeTruthy();
    expect(screen.getByTestId('earth-parallax').style.transform).toMatch(/^(none)?$/);
  });
});
