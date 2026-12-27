import { useSyncExternalStore } from 'react';

/** none = reduced motion, lite = mobile, medium = tablet, full = desktop */
export type MotionTier = 'none' | 'lite' | 'medium' | 'full';

const QUERIES = {
  reduced: '(prefers-reduced-motion: reduce)',
  mobile: '(max-width: 767px)',
  tablet: '(max-width: 1023px)',
};

function canMatch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function getTier(): MotionTier {
  if (!canMatch()) return 'full';
  if (window.matchMedia(QUERIES.reduced).matches) return 'none';
  if (window.matchMedia(QUERIES.mobile).matches) return 'lite';
  if (window.matchMedia(QUERIES.tablet).matches) return 'medium';
  return 'full';
}

function subscribe(onChange: () => void): () => void {
  if (!canMatch()) return () => undefined;
  const lists = Object.values(QUERIES).map((q) => window.matchMedia(q));
  lists.forEach((mql) => mql.addEventListener('change', onChange));
  return () => lists.forEach((mql) => mql.removeEventListener('change', onChange));
}

export function useMotionTier(): MotionTier {
  return useSyncExternalStore(subscribe, getTier, () => 'full');
}
