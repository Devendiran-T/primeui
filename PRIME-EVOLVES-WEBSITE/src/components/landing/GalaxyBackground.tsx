import React, { useMemo } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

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
  const { scrollY } = useScroll();
  const starYRaw = useTransform(scrollY, [0, 2600], [0, -190]);
  const glowYRaw = useTransform(scrollY, [0, 2600], [0, 120]);
  const nebulaScaleRaw = useTransform(scrollY, [0, 2600], [1, 1.16]);
  const nebulaYRaw = useTransform(scrollY, [0, 2600], [0, -70]);
  const starY = useSpring(starYRaw, { stiffness: 90, damping: 26, mass: 0.4 });
  const glowY = useSpring(glowYRaw, { stiffness: 90, damping: 26, mass: 0.4 });
  const nebulaScale = useSpring(nebulaScaleRaw, { stiffness: 80, damping: 26, mass: 0.4 });
  const nebulaY = useSpring(nebulaYRaw, { stiffness: 80, damping: 26, mass: 0.4 });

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

  const orbs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const s1 = Math.sin((i + 3) * 19.31) * 43758.5453;
        const s2 = Math.sin((i + 7) * 53.17) * 43758.5453;
        const rx = s1 - Math.floor(s1);
        const ry = s2 - Math.floor(s2);
        return {
          id: i,
          x: 6 + rx * 88,
          y: 8 + ry * 78,
          size: 8 + (i % 4) * 6,
          duration: 7 + (i % 5) * 2.2,
          delay: (i % 4) * 0.9,
          color: i % 2 === 0 ? 'rgba(180, 76, 255, 0.32)' : 'rgba(124, 58, 237, 0.28)',
        };
      }),
    []
  );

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
        style={{ scale: nebulaScale, y: nebulaY }}
        className="absolute inset-0 will-change-transform"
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
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={{
          y: prefersReducedMotion ? 0 : glowY,
          background:
            'radial-gradient(ellipse 42% 55% at 6% 48%, rgba(139, 32, 255, 0.28) 0%, transparent 70%), radial-gradient(ellipse 42% 55% at 94% 46%, rgba(124, 34, 255, 0.28) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 50% 34%, rgba(100, 61, 255, 0.12) 0%, transparent 70%)',
        }}
      />

      {/* Twinkling starfield & cosmic particles */}
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={{ y: prefersReducedMotion ? 0 : starY }}
      >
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
      </motion.div>

      {/* Subtle floating cosmic bokeh particles */}
      {!prefersReducedMotion && (
        <motion.div
          className="absolute inset-0 will-change-transform"
          style={{ y: glowY }}
        >
          {orbs.map((orb) => (
            <motion.span
              key={orb.id}
              className="absolute rounded-full"
              style={{
                left: `${orb.x}%`,
                top: `${orb.y}%`,
                width: `${orb.size}px`,
                height: `${orb.size}px`,
                background: `radial-gradient(circle, ${orb.color} 0%, transparent 72%)`,
              }}
              animate={{
                y: [-14, 14, -14],
                x: [-8, 8, -8],
                opacity: [0.35, 0.85, 0.35],
              }}
              transition={{
                duration: orb.duration,
                delay: orb.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </motion.div>
      )}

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
