// @vitest-environment jsdom
import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FeatureCards } from '../src/components/landing/FeatureCards';
import { BrokerSection } from '../src/components/landing/BrokerSection';
import { EarthParallax } from '../src/components/landing/EarthParallax';
import { drawSequence, getWalkTime } from '../src/camel-story/horizonSequence';
import type { CamelFigures, CamelPose, Matrix, RiderPose } from '../src/camel-story/camelFigures';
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
  it('keeps sequence inactive at scrollY=0, activates it on scroll, and resets at top', () => {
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
    expect(heroLogo.getAttribute('src')).toBe('/camel-story/logo-camel.webp');

    const walkers = container.querySelectorAll('[data-testid="earth-camel-walker"]');
    expect(walkers).toHaveLength(1);
    const walker = walkers[0] as HTMLElement;
    expect(walker.dataset.active).toBe('false');

    // Start scrolling -> triggers sequence & falling rider
    currentScrollY = 120;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(walker.dataset.active).toBe('true');

    // Scroll back to top -> resets sequence cleanly
    currentScrollY = 0;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(walker.dataset.active).toBe('false');
  });
});

describe('PRIME EVOLVES — Horizon sequence', () => {
  const W = 1440;
  const H = 900;
  const hero = { x: 720, y: 157, scale: 0.3 };

  const frame = (fall: number, walkTime: number | null) => {
    const riders: { m: Matrix; pose: RiderPose }[] = [];
    const camels: { m: Matrix; pose: CamelPose }[] = [];
    const TR: CamelFigures['TR'] = (px, py, x, y, r, sx, sy = Math.abs(sx)) => {
      const C = Math.cos(r);
      const S = Math.sin(r);
      return [C * sx, S * sx, -S * sy, C * sy, px - (C * sx * x - S * sy * y), py - (S * sx * x + C * sy * y)];
    };
    const mul = (m: Matrix, n: Matrix): Matrix => [
      m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
    ];
    const figures = {
      TR,
      ap: (m: Matrix, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
      mul,
      camel: (m: Matrix, pose: CamelPose) => {
        camels.push({ m, pose });
        // Like the real camel: the body sinks while it kneels
        return mul(m, TR(330, 320 + pose.drop, 330, 320, pose.pitch, 1));
      },
      shade: () => undefined,
      rider: (m: Matrix, pose: RiderPose) => void riders.push({ m, pose }),
    } as unknown as CamelFigures;
    drawSequence(figures, { width: W, height: H, fall, walkTime, clock: 1, hero });
    return { rider: riders[0], riderCount: riders.length, camel: camels[0], ap: figures.ap };
  };

  it('shows the man with his legs (not the seated half figure) while he falls and stands', () => {
    for (const fall of [0.15, 0.5, 0.9, 1]) {
      expect(frame(fall, null).rider.pose.seat).toBe(0);
    }
  });

  it('lands the man with his feet on top of the Earth, without a jump', () => {
    const peak = H * (1 - 0.14);
    for (const fall of [0.9999, 1]) {
      const { rider, ap } = frame(fall, null);
      const [x, y] = ap(rider.m, 332, 349);
      expect(Math.abs(x - W / 2)).toBeLessThan(1);
      expect(Math.abs(y - peak)).toBeLessThan(1.5);
    }
  });

  it('floats down on his back in the middle of the screen, without jumps on the way', () => {
    const { rider, ap } = frame(0.5, null);
    const [hipX, hipY] = ap(rider.m, 332, 235);
    const [headX, headY] = ap(rider.m, 332, 120);
    expect(Math.abs(hipX - W / 2)).toBeLessThan(1);
    expect(Math.abs(headX - hipX)).toBeGreaterThan(Math.abs(headY - hipY) * 2);

    let last: [number, number] | null = null;
    for (let fall = 0; fall <= 1; fall += 1 / 600) {
      const step = frame(fall, null);
      const at = step.ap(step.rider.m, 332, 235);
      if (last) expect(Math.hypot(at[0] - last[0], at[1] - last[1])).toBeLessThan(6);
      last = at;
    }
  });

  it('always draws exactly one man, and he moves without jumps from landing to riding away', () => {
    let last: [number, number] | null = null;
    for (let p = 0; p < 1; p += 1 / 1500) {
      const { rider, riderCount, ap } = frame(1, getWalkTime(p, W, H));
      expect(riderCount).toBe(1);
      const at = ap(rider.m, 332, 235);
      if (last) expect(Math.hypot(at[0] - last[0], at[1] - last[1])).toBeLessThan(12);
      last = at;
    }
  });

  it('follows the scrollbar all the way: camel and man are off screen before the next section', () => {
    const start = frame(1, getWalkTime(0, W, H));
    const end = frame(1, getWalkTime(1, W, H));
    expect(start.ap(start.camel.m, 550, 290)[0]).toBeLessThan(0);
    expect(end.ap(end.camel.m, 214, 290)[0]).toBeGreaterThan(W);
  });

  it('lets the man walk to the camel after landing, and they meet at 30% of the screen', () => {
    const at = (p: number) => {
      const f = frame(1, getWalkTime(p, W, H));
      return { man: f.ap(f.rider.m, 332, 349)[0], saddle: f.ap(f.camel.m, 332, 456)[0], pose: f.rider.pose, flip: f.rider.m[0] };
    };
    expect(Math.abs(at(0).man - W / 2)).toBeLessThan(1);

    // The camel sets off right away and is seen coming
    const early = frame(1, getWalkTime(0.04, W, H));
    expect(early.ap(early.camel.m, 556, 290)[0]).toBeGreaterThan(0);

    const midway = at(0.18);
    expect(midway.pose.amp).toBe(1);
    expect(midway.flip).toBeLessThan(0); // faces the camel, which comes from the left
    expect(midway.man).toBeLessThan(W / 2 - 50);
    expect(midway.saddle).toBeLessThan(midway.man);

    const met = at(0.3);
    expect(met.man / W).toBeCloseTo(0.3, 2);
    expect(Math.abs(met.man - met.saddle)).toBeLessThan(15);
    expect(met.pose.amp).toBe(0);
  });

  it('closes the back of the camel while nobody sits on it', () => {
    expect(frame(1, 1).camel.pose.saddle).toBe(1);
  });
});
