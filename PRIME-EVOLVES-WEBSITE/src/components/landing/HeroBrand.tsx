import React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export const HeroBrand: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollOpacity = useTransform(scrollY, [0, 380], [1, prefersReducedMotion ? 1 : 0]);
  const scrollYShift = useTransform(scrollY, [0, 380], [0, prefersReducedMotion ? 0 : -48]);
  const scrollScale = useTransform(scrollY, [0, 380], [1, prefersReducedMotion ? 1 : 0.94]);
  // Hero rider detaches cleanly at scrollY=12px (handed off to falling rider in CamelWalker)
  const heroRiderOpacity = useTransform(scrollY, [0, 10, 16], [1, 1, prefersReducedMotion ? 1 : 0]);

  return (
    <motion.section
      aria-label="Prime Evolves Brand Hero"
      style={{ opacity: scrollOpacity, y: scrollYShift, scale: scrollScale }}
      className="relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-3 pb-4 text-center will-change-transform sm:pt-4 sm:pb-5"
    >
      {/* Large Camel Brand Logo above PRIME EVOLVES (two layers, so the man can leave the camel) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.12, ease: 'easeOut' }}
        className={`relative inline-block ${prefersReducedMotion ? '' : 'animate-float-logo'}`}
      >
        {/* Whole camel without the man: visible once he has jumped off */}
        <img
          src="/camel-story/logo-camel.webp"
          alt="PRIME EVOLVES"
          data-hero-logo=""
          className="h-20 w-auto object-contain sm:h-24 lg:h-[104px]"
        />
        <motion.img
          src="/camel-story/logo.webp"
          alt=""
          aria-hidden="true"
          style={{ opacity: heroRiderOpacity }}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      </motion.div>

      {/* Main Title: PRIME (silver/white) + EVOLVES (neon purple) */}
      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.24, ease: 'easeOut' }}
        className="font-display mt-3 flex flex-wrap items-center justify-center gap-x-4 text-3xl font-extrabold tracking-[0.14em] uppercase sm:text-5xl lg:text-[55px] lg:leading-[1.08]"
      >
        <span className="text-prime-silver">PRIME</span>
        <span className="text-evolves-purple">EVOLVES</span>
      </motion.h1>

      {/* Thin horizontal glowing purple divider + Tagline */}
      <motion.div
        initial={{ opacity: 0, scaleX: 0.7 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.75, delay: 0.36, ease: 'easeOut' }}
        className="mt-3 flex w-full max-w-[660px] flex-col items-center"
      >
        <div
          className="h-[1.5px] w-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(139,32,255,0.35) 18%, rgba(190,110,255,0.95) 50%, rgba(139,32,255,0.35) 82%, transparent 100%)',
            boxShadow: '0 0 18px rgba(160, 68, 255, 0.85)',
          }}
        />
        <p className="mt-3 text-[11px] font-medium tracking-[0.34em] text-[#D8CCF0] uppercase sm:text-xs sm:tracking-[0.44em]">
          TRADE <span className="mx-1.5 text-[#B44CFF]">·</span> ANALYSE{' '}
          <span className="mx-1.5 text-[#B44CFF]">·</span> EVOLVE
        </p>
      </motion.div>
    </motion.section>
  );
};
