import { describe, expect, it } from 'vitest';
import { projectParticle } from '../src/components/landing/scrollParticleField';

const W = 1366;
const H = 650;

describe('scroll particles', () => {
  it('come towards the visitor and spread outwards when scrolling down', () => {
    let checked = 0;
    for (let i = 0; i < 130; i += 1) {
      const a = projectParticle(i, 2, W, H);
      const b = projectParticle(i, 2.05, W, H);
      if (!a || !b || a.depth < 0.06) continue;
      expect(b.radius).toBeGreaterThanOrEqual(a.radius);
      expect(Math.hypot(b.x - W / 2, b.y - H / 2)).toBeGreaterThan(Math.hypot(a.x - W / 2, a.y - H / 2));
      checked += 1;
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('never pop in or out in the middle of the screen', () => {
    const step = 0.002;
    for (let i = 0; i < 130; i += 1) {
      let last = projectParticle(i, 0, W, H);
      for (let t = step; t < 2; t += step) {
        const now = projectParticle(i, t, W, H);
        for (const p of [now && !last ? now : null, last && !now ? last : null]) {
          if (!p) continue;
          const inside = p.x > 40 && p.x < W - 40 && p.y > 40 && p.y < H - 40;
          if (inside) expect(p.alpha).toBeLessThan(0.05);
        }
        last = now;
      }
    }
  });
});
