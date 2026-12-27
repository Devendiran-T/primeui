import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform, type Variants } from 'framer-motion';
import { useMotionTier } from '../../hooks/useMotionTier';
import { useSectionScroll } from './SectionScrollStage';

const EASE = [0.22, 1, 0.36, 1] as const;

export type RevealDirection = 'up' | 'down' | 'left' | 'right';

interface RevealProps {
  children: React.ReactNode;
  /** Classes for the static outer element that takes part in layout. */
  className?: string;
  /** Stagger delay in seconds (used for mount/in-view reveals). */
  delay?: number;
  /** Adds a scale-in. */
  scale?: boolean;
  /** Adds 3D perspective tilt-in (rotateX + scale), matching the reference card fly-in. */
  perspective3d?: boolean;
  /** Adds a blur-to-sharp cinematic focus transition for headings. */
  blurReveal?: boolean;
  /** Entrance direction. */
  direction?: RevealDirection;
  /** When false, uses continuous scroll-scrubbed animation for below-the-fold sections. */
  once?: boolean;
}

const ScrubbedReveal: React.FC<Omit<RevealProps, 'once' | 'delay'> & { isMobile: boolean }> = ({
  children,
  className,
  scale = false,
  perspective3d = false,
  blurReveal = false,
  direction = 'up',
  isMobile,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stageCtx = useSectionScroll();
  const { scrollYProgress: localRaw } = useScroll({
    target: outerRef,
    offset: ['start 96%', 'start 46%'],
  });

  const localSmooth = useSpring(localRaw, { stiffness: 180, damping: 28, mass: 0.25 });
  const isPinned = Boolean(stageCtx?.isPinned);
  const smooth = isPinned && stageCtx ? stageCtx.scrollYProgress : localSmooth;

  const dist = isMobile ? 42 : 96;
  const startX = direction === 'left' ? -dist : direction === 'right' ? dist : 0;
  const startY = direction === 'up' ? dist : direction === 'down' ? -dist : 0;

  const opacity = useTransform(
    smooth,
    isPinned ? [0.02, 0.2, 0.74, 0.96] : [0, 0.25, 1],
    isPinned ? [0.05, 1, 1, 0.12] : [0.05, 0.45, 1]
  );
  const x = useTransform(smooth, isPinned ? [0.02, 0.28, 0.74, 0.96] : [0, 1], isPinned ? [startX, 0, 0, 0] : [startX, 0]);
  const y = useTransform(smooth, isPinned ? [0.02, 0.28, 0.74, 0.96] : [0, 1], isPinned ? [startY, 0, 0, -40] : [startY, 0]);
  const scaleVal = useTransform(
    smooth,
    isPinned ? [0.02, 0.28, 0.74, 0.96] : [0, 1],
    isPinned
      ? [perspective3d ? 0.74 : scale ? 0.8 : 1, 1, 1, 0.88]
      : [perspective3d ? 0.78 : scale ? 0.86 : 1, 1]
  );
  const rotateX = useTransform(
    smooth,
    isPinned ? [0.02, 0.28] : [0, 1],
    [perspective3d && !isMobile ? 26 : 0, 0]
  );
  const filter = useTransform(
    smooth,
    isPinned ? [0.02, 0.24, 0.74, 0.96] : [0, 0.85, 1],
    blurReveal && !isMobile
      ? isPinned
        ? ['blur(10px)', 'blur(0px)', 'blur(0px)', 'blur(4px)']
        : ['blur(8px)', 'blur(1px)', 'blur(0px)']
      : isPinned
        ? ['blur(0px)', 'blur(0px)', 'blur(0px)', 'blur(0px)']
        : ['blur(0px)', 'blur(0px)', 'blur(0px)']
  );

  return (
    <div
      ref={outerRef}
      className={className}
      style={perspective3d && !isMobile ? { perspective: 1000 } : undefined}
    >
      <motion.div
        className="h-full will-change-transform"
        style={{
          opacity,
          x,
          y,
          scale: scaleVal,
          rotateX,
          filter,
          transformStyle: perspective3d && !isMobile ? 'preserve-3d' : undefined,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Scroll-triggered / scroll-scrubbed cinematic reveal.
 * - For `once={false}` (Sections 02–05): continuously scrubbed by scroll progress so every
 *   scroll tick visibly animates cards & headings into place and reverses when scrolling up.
 * - For `once={true}` (initial mount): smooth staggered entrance.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className,
  delay = 0,
  scale = false,
  perspective3d = false,
  blurReveal = false,
  direction = 'up',
  once = true,
}) => {
  const tier = useMotionTier();

  if (tier === 'none' && once) {
    return (
      <div className={className}>
        <div className="h-full">{children}</div>
      </div>
    );
  }

  if (!once) {
    return (
      <ScrubbedReveal
        className={className}
        scale={scale}
        perspective3d={perspective3d}
        blurReveal={blurReveal}
        direction={direction}
        isMobile={tier === 'lite'}
      >
        {children}
      </ScrubbedReveal>
    );
  }

  const dist = tier === 'lite' ? 12 : 28;
  const offsetX = direction === 'left' ? -dist : direction === 'right' ? dist : 0;
  const offsetY = direction === 'up' ? dist : direction === 'down' ? -dist : 0;
  const use3d = perspective3d && tier !== 'lite';
  const useScale = scale && tier !== 'lite';

  const variants: Variants = {
    hidden: {
      opacity: 0,
      x: offsetX,
      y: offsetY,
      scale: use3d ? 0.84 : useScale ? 0.88 : 1,
      rotateX: use3d ? 22 : 0,
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotateX: 0,
      transition: { duration: 0.7, delay, ease: EASE },
    },
  };

  return (
    <motion.div
      className={className}
      style={use3d ? { perspective: 1000 } : undefined}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
    >
      <motion.div
        className="h-full will-change-transform"
        style={use3d ? { transformStyle: 'preserve-3d' } : undefined}
        variants={variants}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};
