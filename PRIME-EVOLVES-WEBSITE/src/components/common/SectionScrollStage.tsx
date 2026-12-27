import React, { createContext, useContext, useRef } from 'react';
import { motion, type MotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { useMotionTier } from '../../hooks/useMotionTier';

interface SectionScrollContextValue {
  scrollYProgress: MotionValue<number>;
  isPinned: boolean;
}

const SectionScrollContext = createContext<SectionScrollContextValue | null>(null);

export function useSectionScroll(): SectionScrollContextValue | null {
  return useContext(SectionScrollContext);
}

interface SectionScrollStageProps {
  children: React.ReactNode;
  className?: string;
  /** Tall runway height on desktop/tablet so the sticky stage can play entrance, hold, and exit. */
  runwayClassName?: string;
  /** Disable sticky pinning (e.g. for compact footer) while still providing scroll progress. */
  pinned?: boolean;
  /** Also hold the section still on phones. Its content should fit on one phone screen. */
  pinOnMobile?: boolean;
  /** Position and size of the held stage. */
  stageClassName?: string;
}

/**
 * Scroll-driven viewport stage:
 * - On desktop/tablet (`full` / `medium`), pins the section content inside a tall scroll runway
 *   so cards, headings, and background glow visibly assemble from 3D depth, hold, and recede.
 * - Reverses smoothly when scrolling back up.
 */
export const SectionScrollStage: React.FC<SectionScrollStageProps> = ({
  children,
  className = '',
  runwayClassName = 'md:min-h-[155vh]',
  pinned = true,
  pinOnMobile = false,
  stageClassName = 'top-[74px] min-h-[calc(100vh-84px)] py-4',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const tier = useMotionTier();
  const isMobile = tier === 'lite';
  const isPinned = pinned && (!isMobile || pinOnMobile);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.3,
  });

  const scale = useTransform(
    smoothProgress,
    [0, 0.22, 0.72, 1],
    isMobile ? [0.94, 1, 1, 0.95] : [0.84, 1, 1, 0.85]
  );
  const y = useTransform(
    smoothProgress,
    [0, 0.22, 0.72, 1],
    isMobile ? [36, 0, 0, -28] : [90, 0, 0, -90]
  );
  const opacity = useTransform(
    smoothProgress,
    [0, 0.14, 0.76, 1],
    isMobile ? [0.3, 1, 1, 0.3] : [0.1, 1, 1, 0.12]
  );

  // Ambient purple spotlight behind the stage that breathes & shifts with scroll
  const glowScale = useTransform(smoothProgress, [0, 0.45, 1], [0.65, 1.15, 0.8]);
  const glowOpacity = useTransform(smoothProgress, [0, 0.35, 0.7, 1], [0.15, 0.65, 0.55, 0.15]);
  const glowY = useTransform(smoothProgress, [0, 1], [60, -80]);

  return (
    <SectionScrollContext.Provider value={{ scrollYProgress: smoothProgress, isPinned }}>
      <div
        ref={ref}
        className={`relative ${isPinned ? runwayClassName : ''}`}
      >
        <div
          className={
            isPinned
              ? `sticky flex w-full flex-col justify-center overflow-x-clip ${stageClassName}`
              : 'relative w-full'
          }
        >
          {/* Scroll-reactive ambient nebula spotlight */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
            style={{
              scale: glowScale,
              opacity: glowOpacity,
              y: glowY,
              background:
                'radial-gradient(ellipse at center, rgba(168, 85, 247, 0.24) 0%, rgba(124, 58, 237, 0.1) 45%, transparent 72%)',
              filter: 'blur(36px)',
            }}
          />

          <motion.div
            style={{ scale, y, opacity }}
            className={`${className} will-change-transform`}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </SectionScrollContext.Provider>
  );
};
