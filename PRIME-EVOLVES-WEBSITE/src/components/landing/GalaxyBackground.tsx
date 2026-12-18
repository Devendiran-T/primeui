import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  color: string;
}

export const GalaxyBackground: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  const stars = useMemo<Star[]>(() => {
    const colors = ['#FFFFFF', '#E6D4FF', '#B44CFF', '#8A6CFF', '#D7B5FF'];
    // Deterministic pseudo-random stars so there is zero hydration/render jitter
    return Array.from({ length: 36 }, (_, i) => {
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 43758.5453;
      const seed3 = Math.sin(i * 39.346) * 43758.5453;
      const rx = seed1 - Math.floor(seed1);
      const ry = seed2 - Math.floor(seed2);
      const rz = seed3 - Math.floor(seed3);

      return {
        id: i,
        x: rx * 100,
        y: ry * 82, // Keep stars mostly above the Earth horizon
        size: rz > 0.85 ? 2.6 : rz > 0.5 ? 1.8 : 1.1,
        duration: 2.8 + (i % 5) * 0.9,
        delay: (i % 7) * 0.45,
        color: colors[i % colors.length],
      };
    });
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#03020A]"
      aria-hidden="true"
    >
      {/* Primary high-resolution purple nebula artwork */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.95 }}
        transition={{ duration: prefersReducedMotion ? 0 : 1.1, ease: 'easeOut' }}
        className="absolute inset-0"
      >
        <img
          src="/assets/backgrounds/galaxy-bg.jpg"
          alt=""
          className={`h-full w-full object-cover object-center ${
            prefersReducedMotion ? '' : 'animate-nebula'
          }`}
          loading="eager"
          decoding="async"
        />
      </motion.div>

      {/* Side electric-purple & blue-violet cosmic energy washes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 42% 55% at 6% 48%, rgba(139, 32, 255, 0.28) 0%, transparent 70%), radial-gradient(ellipse 42% 55% at 94% 46%, rgba(124, 34, 255, 0.28) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 50% 34%, rgba(100, 61, 255, 0.12) 0%, transparent 70%)',
        }}
      />

      {/* Twinkling starfield & cosmic particles */}
      <div className="absolute inset-0">
        {stars.map((star, idx) => (
          <span
            key={star.id}
            className={`absolute rounded-full ${
              idx > 20 ? 'hidden md:block' : 'block'
            } ${prefersReducedMotion ? '' : 'animate-twinkle'}`}
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.color,
                '--twinkle-dur': `${star.duration}s`,
                '--twinkle-delay': `${star.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle vignette to preserve deep space contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(3,2,10,0.55) 0%, rgba(3,2,10,0.08) 28%, rgba(3,2,10,0.12) 70%, rgba(3,2,10,0.65) 100%)',
        }}
      />
    </div>
  );
};
