import { describe, expect, it } from 'vitest';
import { getLanding, getOrbitPose, LANDED } from '../src/components/common/orbitPath';

const SLOTS = [
  { x: -190, y: -86 },
  { x: 190, y: -86 },
  { x: -190, y: 86 },
  { x: 190, y: 86 },
];
const pose = (p: number, i: number) => getOrbitPose(p, i, 4, SLOTS[i], 1366);

describe('broker cards circling into place', () => {
  it('start hidden and all end exactly in their places', () => {
    SLOTS.forEach((_, i) => {
      expect(pose(0, i).opacity).toBe(0);
      expect(pose(1, i)).toEqual(LANDED);
    });
  });

  it('go left, pass close in front, then right, and shrink away before landing', () => {
    SLOTS.forEach((slot, i) => {
      const path = Array.from({ length: 501 }, (_, k) => ({ ...pose(k / 500, i), k }));
      const nearest = path.reduce((a, b) => (b.scale > a.scale ? b : a));
      const left = path.reduce((a, b) => (b.x < a.x ? b : a));
      const right = path.reduce((a, b) => (b.x > a.x ? b : a));
      expect(nearest.scale).toBeGreaterThan(1.3);
      expect(Math.abs(nearest.x + slot.x)).toBeLessThan(30);
      expect(left.k).toBeLessThan(nearest.k);
      expect(right.k).toBeGreaterThan(nearest.k);
      expect(Math.min(...path.slice(right.k).map((p) => p.scale))).toBeLessThan(0.5);
    });
  });

  it('move without jumps and land one after another', () => {
    SLOTS.forEach((_, i) => {
      for (let p = 0.001; p <= 1; p += 0.001) {
        const a = pose(p - 0.001, i);
        const b = pose(p, i);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(25);
      }
    });
    expect(pose(0.71, 0)).toEqual(LANDED);
    expect(pose(0.71, 1)).not.toEqual(LANDED);
    // The session times follow this value: nothing while the cards still circle
    expect(SLOTS.map((_, i) => getLanding(0.5, i, 4))).toEqual([0, 0, 0, 0]);
    expect(getLanding(0.71, 0, 4)).toBe(1);
    expect(getLanding(0.71, 3, 4)).toBe(0);
    expect(getLanding(1, 3, 4)).toBe(1);
  });
});
