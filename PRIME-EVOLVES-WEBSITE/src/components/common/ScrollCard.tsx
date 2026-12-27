import React, { useRef } from 'react';
import { motion, type MotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { useMotionTier } from '../../hooks/useMotionTier';
import { useSectionScroll } from './SectionScrollStage';

interface ScrollCardProps {
  children: React.ReactNode;
  index: number;
  className?: string;
  /** Horizontal starting offset (px) before converging into the grid. */
  fromX?: number;
  /** Vertical starting offset (px) before converging into the grid. */
  fromY?: number;
  /** 3D Y-axis tilt (deg) at entrance. */
  fromRotateY?: number;
  /** 3D X-axis tilt (deg) at entrance. */
  fromRotateX?: number;
  /** Starting scale before converging. */
  fromScale?: number;
}

const InnerScrollCard: React.FC<
  ScrollCardProps & { progress: MotionValue<number>; isPinned: boolean; isMobile: boolean }
> = ({
  children,
  index,
  className,
  fromX = 0,
  fromY = 80,
  fromRotateY = 0,
  fromRotateX = 18,
  fromScale = 0.68,
  progress,
  isPinned,
  isMobile,
}) => {
  const enterStart = Math.min(0.28, 0.08 + index * 0.045);
  const enterEnd = Math.min(0.56, enterStart + 0.24);
  const exitStart = 0.68 + Math.min(0.08, index * 0.02);
  const exitEnd = 0.96;

  const mult = isMobile ? 0.35 : 1;
  const targetX = fromX * mult;
  const targetY = fromY * mult;
  const targetRotY = isMobile ? 0 : fromRotateY;
  const targetRotX = isMobile ? 0 : fromRotateX;

  const x = useTransform(
    progress,
    isPinned ? [enterStart, enterEnd, exitStart, exitEnd] : [0, 0.85],
    isPinned ? [targetX, 0, 0, targetX * 0.55] : [targetX, 0]
  );
  const y = useTransform(
    progress,
    isPinned ? [enterStart, enterEnd, exitStart, exitEnd] : [0, 0.85],
    isPinned ? [targetY, 0, 0, -45 * mult] : [targetY, 0]
  );
  const scale = useTransform(
    progress,
    isPinned ? [enterStart, enterEnd, exitStart, exitEnd] : [0, 0.85],
    isPinned ? [fromScale, 1, 1, 0.84] : [fromScale, 1]
  );
  const rotateY = useTransform(
    progress,
    isPinned ? [enterStart, enterEnd, exitStart, exitEnd] : [0, 0.85],
    isPinned ? [targetRotY, 0, 0, -targetRotY * 0.5] : [targetRotY, 0]
  );
  const rotateX = useTransform(
    progress,
    isPinned ? [enterStart, enterEnd, exitStart, exitEnd] : [0, 0.85],
    isPinned ? [targetRotX, 0, 0, -10] : [targetRotX, 0]
  );
  const opacity = useTransform(
    progress,
    isPinned ? [enterStart, enterStart + 0.1, exitStart, exitEnd] : [0, 0.35, 0.85],
    isPinned ? [0, 1, 1, 0.12] : [0.05, 0.65, 1]
  );

  return (
    <div className={className} style={!isMobile ? { perspective: 1200 } : undefined}>
      <motion.div
        className="h-full will-change-transform"
        style={{
          x,
          y,
          scale,
          rotateY,
          rotateX,
          opacity,
          transformStyle: !isMobile ? 'preserve-3d' : undefined,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

const LocalScrollCard: React.FC<ScrollCardProps & { isMobile: boolean }> = ({
  isMobile,
  ...props
}) => {
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: localRaw } = useScroll({
    target: fallbackRef,
    offset: ['start 96%', 'start 42%'],
  });
  const localSmooth = useSpring(localRaw, { stiffness: 160, damping: 26, mass: 0.25 });

  return (
    <div ref={fallbackRef} className={props.className}>
      <InnerScrollCard
        {...props}
        progress={localSmooth}
        isPinned={false}
        isMobile={isMobile}
      />
    </div>
  );
};

/**
 * 3D perspective scroll-driven card: starts spread outward & tilted in 3D space
 * and converges smoothly into its grid slot as the user scrolls through the section.
 */
export const ScrollCard: React.FC<ScrollCardProps> = (props) => {
  const tier = useMotionTier();
  const stageCtx = useSectionScroll();
  const isMobile = tier === 'lite';

  if (stageCtx) {
    return (
      <InnerScrollCard
        {...props}
        progress={stageCtx.scrollYProgress}
        isPinned={stageCtx.isPinned}
        isMobile={isMobile}
      />
    );
  }

  return <LocalScrollCard {...props} isMobile={isMobile} />;
};
