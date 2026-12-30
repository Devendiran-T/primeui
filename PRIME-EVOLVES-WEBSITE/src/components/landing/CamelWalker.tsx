import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { createFigures, type CamelFigures } from '../../camel-story/camelFigures';
import { drawEffectsBehind, drawEffectsInFront, SKY_MARGIN } from '../../camel-story/fallEffects';
import {
  drawSequence,
  getWalkTime,
  type HeroLogoPlacement,
} from '../../camel-story/horizonSequence';

const START_SCROLL_Y = 12;
const RESET_SCROLL_Y = 8;
/** Share of the story's scroll distance in which the man falls. */
const FALL_SHARE = 0.28;
const MAX_DPR = 1.5;

/** The hero logo picture shows 348 logo units of height. */
const HERO_LOGO_UNITS = 348;

interface CamelWalkerProps {
  /** Empty stretch of page that keeps the horizon clear until the story is over. */
  stageRef?: React.RefObject<HTMLElement | null>;
  /** Called when the browser cannot draw the figures, so the empty stretch can be removed. */
  onUnavailable?: () => void;
}

/**
 * Scroll story on the Earth's horizon: the man drops from the hero logo and lands on his feet,
 * he and the camel walk to each other, it kneels, he climbs on and they ride away.
 * Every step follows the scrollbar, forwards and backwards, at any scrolling speed.
 */
export const CamelWalker: React.FC<CamelWalkerProps> = ({ stageRef, onUnavailable }) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sequenceStarted, setSequenceStarted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let figures: CamelFigures | null = null;
    let context: CanvasRenderingContext2D | null = null;
    let rafId = 0;
    let lastTime = 0;
    let started = false;
    let progress = 0;
    let clock = 0;
    let width = 0;
    let height = 0;
    let hero: HeroLogoPlacement = { x: 0, y: 0, scale: 0.3 };

    // Layout position of the logo when scrolling starts. Offsets ignore the hero's scroll transforms.
    const measureHero = () => {
      const logo = document.querySelector<HTMLElement>('[data-hero-logo]');
      if (!logo?.offsetHeight) {
        hero = { x: width / 2, y: height * 0.18, scale: 0.3 };
        return;
      }
      let left = 0;
      let top = -START_SCROLL_Y;
      for (let el: Element | null = logo; el instanceof HTMLElement; el = el.offsetParent) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      hero = {
        x: left + logo.offsetWidth / 2,
        y: top + logo.offsetHeight / 2,
        scale: logo.offsetHeight / HERO_LOGO_UNITS,
      };
    };

    /** 0 = scrolling starts, 1 = the next section is about to enter the screen. */
    const getScrollProgress = () => {
      const stage = stageRef?.current?.getBoundingClientRect();
      const end = stage?.height ? stage.bottom + window.scrollY - window.innerHeight : height * 2.5;
      const distance = Math.max(1, end - START_SCROLL_Y);
      return Math.min(1, Math.max(0, (window.scrollY - START_SCROLL_Y) / distance));
    };

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      measureHero();
      if (!figures) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = figures.G.canvas.width = Math.round(width * dpr);
      figures.G.canvas.height = Math.round(height * dpr);
      canvas.height = Math.round(height * (1 + SKY_MARGIN) * dpr);
    };

    const render = () => {
      if (!figures || !context) return;
      const { G, uu } = figures;
      G.viewport(0, 0, G.canvas.width, G.canvas.height);
      G.uniform2f(uu.view, width, height);
      G.clearColor(0, 0, 0, 0);
      G.clear(G.COLOR_BUFFER_BIT);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (started && progress < 1) {
        const fall = Math.min(1, progress / FALL_SHARE);
        const walk = (progress - FALL_SHARE) / (1 - FALL_SHARE);
        const walkTime = walk > 0 ? getWalkTime(walk, width, height) : null;
        const info = drawSequence(figures, { width, height, fall, walkTime, clock, hero });
        const effects = { width, height, fall, clock, info };
        const dpr = canvas.width / width;
        context.setTransform(dpr, 0, 0, dpr, 0, height * SKY_MARGIN * dpr);
        drawEffectsBehind(context, effects);
        context.drawImage(G.canvas, 0, 0, width, height);
        drawEffectsInFront(context, effects);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      // With reduced motion the story still follows the scrollbar, but nothing moves by itself
      if (!prefersReducedMotion) clock += dt;

      // Follow the scrollbar closely, with just enough smoothing to hide mouse wheel steps.
      const target = getScrollProgress();
      progress += (target - progress) * (1 - Math.exp(-dt * 16));
      if (Math.abs(target - progress) < 0.0003) progress = target;

      render();
      schedule();
    };

    const schedule = () => {
      if (rafId || disposed || !figures || !started || document.hidden) return;
      // Rode out of view and nothing left to catch up with
      if (progress === 1 && getScrollProgress() === 1) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!started && y > START_SCROLL_Y) {
        started = true;
        // Page opened further down: show that moment directly instead of racing through the story
        progress = y > height ? getScrollProgress() : 0;
        setSequenceStarted(true);
      } else if (started && y <= RESET_SCROLL_Y) {
        started = false;
        progress = 0;
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        setSequenceStarted(false);
        render();
      }
      schedule();
    };

    const onResize = () => {
      resize();
      render();
    };

    resize();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', schedule);

    createFigures({ base: `${import.meta.env.BASE_URL}camel-story/` })
      .then((loaded) => {
        if (disposed) {
          loaded.G.getExtension('WEBGL_lose_context')?.loseContext();
          return;
        }
        figures = loaded;
        context = canvas.getContext('2d');
        resize();
        schedule();
      })
      .catch((error: unknown) => {
        // Decoration only: without WebGL2 the page simply has no camel on the horizon.
        console.warn('Camel animation is not available:', error);
        if (!disposed) onUnavailable?.();
      });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', schedule);
      figures?.G.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [prefersReducedMotion, stageRef, onUnavailable]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="earth-camel-walker"
      data-active={sequenceStarted}
      className="pointer-events-none absolute bottom-0 left-0 z-[15] w-full select-none"
      style={{ height: `${(1 + SKY_MARGIN) * 100}%` }}
      aria-hidden="true"
    />
  );
};
