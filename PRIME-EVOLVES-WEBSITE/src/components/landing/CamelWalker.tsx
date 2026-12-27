import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { createFigures, type CamelFigures } from '../../camel-story/camelFigures';
import {
  drawSequence,
  drawStill,
  getSequenceDuration,
  type HeroLogoPlacement,
} from '../../camel-story/horizonSequence';

const START_SCROLL_Y = 12;
const RESET_SCROLL_Y = 8;
/** The man's fall follows the scrollbar over this distance. */
const FALL_SCROLL_DISTANCE = 250;
const MAX_DPR = 2;

/** The hero logo picture shows 348 logo units of height. */
const HERO_LOGO_UNITS = 348;

/**
 * Scroll story on the Earth's horizon: the man drops from the hero logo and lands on his feet,
 * the camel walks in and kneels, he climbs on and they ride away.
 */
export const CamelWalker: React.FC = () => {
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
    let finished = false;
    let fall = 0;
    let clock = 0;
    let walkTime: number | null = null;
    let width = 0;
    let height = 0;
    let hero: HeroLogoPlacement = { x: 0, y: 0, scale: 0.3 };

    const measureHero = () => {
      const stage = canvas.getBoundingClientRect();
      const logo = document.querySelector('[data-hero-logo]')?.getBoundingClientRect();
      hero = logo?.height
        ? {
            x: logo.left - stage.left + logo.width / 2,
            y: logo.top - stage.top + logo.height / 2,
            scale: logo.height / HERO_LOGO_UNITS,
          }
        : { x: width / 2, y: height * 0.18, scale: 0.3 };
    };

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      if (!figures) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = figures.G.canvas.width = Math.round(width * dpr);
      canvas.height = figures.G.canvas.height = Math.round(height * dpr);
    };

    const render = () => {
      if (!figures || !context) return;
      const { G, uu } = figures;
      G.viewport(0, 0, canvas.width, canvas.height);
      G.uniform2f(uu.view, width, height);
      G.clearColor(0, 0, 0, 0);
      G.clear(G.COLOR_BUFFER_BIT);
      if (started && !finished) {
        if (prefersReducedMotion) drawStill(figures, width, height);
        else drawSequence(figures, { width, height, fall, walkTime, clock, hero });
      }
      context.globalCompositeOperation = 'copy';
      context.drawImage(G.canvas, 0, 0);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      clock += dt;

      if (fall < 1) {
        // Follow the scrollbar softly, so a fast flick still shows a fall and not a jump.
        const target = Math.min(1, Math.max(0, (window.scrollY - START_SCROLL_Y) / FALL_SCROLL_DISTANCE));
        fall += Math.min((target - fall) * (1 - Math.exp(-dt * 9)), dt * 1.5);
        if (target === 1 && fall > 0.995) fall = 1;
        fall = Math.max(0, fall);
      } else {
        walkTime = (walkTime ?? 0) + dt;
        if (walkTime > getSequenceDuration(width, height)) finished = true;
      }

      render();
      schedule();
    };

    const schedule = () => {
      if (rafId || disposed || !figures || !started || finished || document.hidden) return;
      if (prefersReducedMotion) {
        render();
        return;
      }
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (!started && y > START_SCROLL_Y) {
        started = true;
        measureHero();
        setSequenceStarted(true);
        schedule();
      } else if (started && y <= RESET_SCROLL_Y) {
        started = false;
        finished = false;
        fall = 0;
        clock = 0;
        walkTime = null;
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        setSequenceStarted(false);
        render();
      }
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
      });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', schedule);
      figures?.G.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="earth-camel-walker"
      data-active={sequenceStarted}
      className="pointer-events-none absolute inset-0 z-[15] h-full w-full select-none"
      aria-hidden="true"
    />
  );
};
