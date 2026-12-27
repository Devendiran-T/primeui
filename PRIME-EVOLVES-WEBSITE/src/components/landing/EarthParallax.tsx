import React from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useMotionTier } from '../../hooks/useMotionTier';
import { EARTH_DRIFT } from './earthDrift';

/**
 * Moves the existing Earth layer by a few pixels as the hero scrolls away.
 * At scroll position 0 the offset is 0, so the Earth looks exactly as it does without this wrapper.
 * It only ever drifts downwards, so no gap can open beneath the horizon.
 */
export const EarthParallax: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const drift = EARTH_DRIFT[useMotionTier()];
  const { scrollY } = useScroll();
  const target = useTransform(scrollY, (value) => {
    const viewportH = Math.max(1, window.innerHeight);
    return Math.min(1, Math.max(0, value / viewportH)) * viewportH * drift;
  });
  const y = useSpring(target, { stiffness: 120, damping: 28, mass: 0.4 });

  return (
    <motion.div
      data-testid="earth-parallax"
      className="pointer-events-none fixed inset-0 z-10"
      style={{ y: drift === 0 ? 0 : y }}
    >
      {children}
    </motion.div>
  );
};
