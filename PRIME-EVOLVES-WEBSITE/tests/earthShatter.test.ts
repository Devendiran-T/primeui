import { describe, expect, it } from 'vitest';
import { getShatterProgress } from '../src/components/landing/earthShatter';

describe('Earth breaking into lights', () => {
  const VH = 650;
  const STAGE = VH;

  it('is whole before the stage, gone when the next section comes in, and reverses', () => {
    expect(getShatterProgress(VH, STAGE, VH)).toBe(0);
    expect(getShatterProgress(VH * 0.72, STAGE, VH)).toBe(0);
    // The stage's lower edge, where the next section begins, has come up a little
    expect(getShatterProgress(VH * 0.68 - STAGE, STAGE, VH)).toBeCloseTo(1);
    expect(getShatterProgress(-5000, STAGE, VH)).toBe(1);

    const down = Array.from({ length: 50 }, (_, i) => getShatterProgress(VH - i * 20, STAGE, VH));
    down.forEach((p, i) => i && expect(p).toBeGreaterThanOrEqual(down[i - 1]));
  });

  it('keeps the Earth when there is no stage', () => {
    expect(getShatterProgress(0, 0, VH)).toBe(0);
  });
});
