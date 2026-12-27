import React, { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { getOrbitPose, type OrbitSlot } from './orbitPath';

interface OrbitGridProps {
  /** Receives the element that spans the whole held stretch of page. */
  runwayRef?: React.RefObject<HTMLDivElement | null>;
  /** Receives how far the cards have come, 0..1, so that other things can move along with them. */
  progressValue?: MotionValue<number>;
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  gridClassName?: string;
}

/**
 * Holds the section still while its cards circle in from the distance and settle in the grid.
 * Follows the scrollbar in both directions. Without scripting the cards simply stand in place.
 */
export const OrbitGrid: React.FC<OrbitGridProps> = ({
  runwayRef: outerRef,
  progressValue,
  header,
  children,
  className = '',
  gridClassName = '',
}) => {
  const ownRef = useRef<HTMLDivElement | null>(null);
  const runwayRef = outerRef ?? ownRef;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const runway = runwayRef.current;
    const stage = stageRef.current;
    const grid = gridRef.current;
    if (!runway || !stage || !grid) return;

    // Each slot keeps its place in the layout; only the card inside it moves
    const slots = Array.from(grid.children) as HTMLElement[];
    const cards = slots.map((slot) => slot.firstElementChild as HTMLElement);
    let places: OrbitSlot[] = [];
    let viewportWidth = 0;
    let rafId = 0;
    let lastTime = 0;
    let progress = -1;

    const measure = () => {
      viewportWidth = document.documentElement.clientWidth;
      // Content taller than the screen is held with its lower edge on the screen's lower edge
      stage.style.top = `${Math.min(0, window.innerHeight - stage.offsetHeight)}px`;
      const box = grid.getBoundingClientRect();
      places = slots.map((slot) => {
        const r = slot.getBoundingClientRect();
        return {
          x: r.left + r.width / 2 - (box.left + box.width / 2),
          y: r.top + r.height / 2 - (box.top + box.height / 2),
        };
      });
    };

    const getProgress = () => {
      const rect = runway.getBoundingClientRect();
      const vh = window.innerHeight;
      // Starts shortly before the section is held, ends shortly before it is released
      const start = vh * 0.3;
      const distance = rect.height - stage.offsetHeight + start - vh * 0.45;
      if (rect.height === 0 || distance <= 0) return 1;
      return Math.min(1, Math.max(0, (start - rect.top) / distance));
    };

    const render = () => {
      progressValue?.set(progress);
      cards.forEach((card, i) => {
        const pose = getOrbitPose(progress, i, cards.length, places[i], viewportWidth);
        const landed = pose.layer === 0;
        card.style.transform = landed
          ? 'none'
          : `translate3d(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px,0) scale(${pose.scale.toFixed(4)}) perspective(900px) rotateY(${pose.rotateY.toFixed(2)}deg)`;
        // Distant cards are lit up, otherwise they get lost against the dark sky
        const light = 1 + Math.max(0, 1 - pose.scale) * 1.6;
        card.style.filter = landed || light < 1.01 ? 'none' : `brightness(${light.toFixed(2)})`;
        card.style.opacity = String(pose.opacity);
        card.style.visibility = pose.opacity === 0 ? 'hidden' : 'visible';
        slots[i].style.zIndex = String(pose.layer);
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const target = getProgress();
      progress += (target - progress) * (1 - Math.exp(-dt * 12));
      if (Math.abs(target - progress) < 0.0004) progress = target;
      render();
      if (progress !== target) rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (rafId || getProgress() === progress) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const onResize = () => {
      measure();
      progress = getProgress();
      render();
    };

    onResize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    observer?.observe(stage);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', onResize);
    };
  }, [runwayRef, progressValue]);

  return (
    <div ref={runwayRef} className="relative h-[320svh]" data-testid="orbit-runway">
      <div
        ref={stageRef}
        className={`sticky top-0 flex min-h-[100svh] w-full flex-col justify-center overflow-x-clip ${className}`}
      >
        {header}
        <div ref={gridRef} className={gridClassName}>
          {React.Children.map(children, (child) => (
            <div className="relative w-full max-w-[360px]">
              <div className="will-change-transform">{child}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
