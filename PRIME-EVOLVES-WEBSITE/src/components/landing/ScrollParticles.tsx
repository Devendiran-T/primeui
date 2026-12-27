import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { projectParticle } from './scrollParticleField';

/** Scrolling this many pixels flies through the whole field once. */
const FIELD_LENGTH_PX = 1500;
/** Slow drift without scrolling, in field lengths per second. */
const IDLE_SPEED = 0.008;
const MAX_DPR = 1.5;
const SPRITE_SIZE = 96;

/** Core and glow colours: the site's violet and lilac, with a little of the logo's gold. */
const COLORS: Array<[string, string]> = [
  ['236,214,255', '160,60,255'],
  ['214,170,255', '124,34,255'],
  ['255,255,255', '180,110,255'],
  ['255,232,170', '255,176,40'],
];

function createSprite([core, glow]: [string, string]) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (!ctx) return null;
  const half = SPRITE_SIZE / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, `rgba(${core},1)`);
  g.addColorStop(0.2, `rgba(${core},0.9)`);
  g.addColorStop(0.42, `rgba(${glow},0.45)`);
  g.addColorStop(1, `rgba(${glow},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return sprite;
}

/**
 * Small glowing lights that rush towards the visitor while the page scrolls, in front of the content.
 * With reduced motion they move only with the scrollbar and never by themselves.
 */
export const ScrollParticles: React.FC = () => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const sprites = COLORS.map(createSprite);

    let width = 0;
    let height = 0;
    let count = 0;
    let rafId = 0;
    let lastTime = 0;
    let idle = 0;
    let scrolled = window.scrollY / FIELD_LENGTH_PX;
    let speed = 0;

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      count = width < 768 ? 70 : 130;
    };

    // Elements marked with data-particles-behind, such as photos, stay free of lights
    let covered = '';
    const clearCovered = () => {
      covered = '';
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      document.querySelectorAll<HTMLElement>('[data-particles-behind]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > height || r.width === 0) return;
        covered += `${r.left.toFixed(1)},${r.top.toFixed(1)},${r.width.toFixed(1)};`;
        ctx.beginPath();
        ctx.roundRect(
          r.left,
          r.top,
          r.width,
          r.height,
          parseFloat(getComputedStyle(el).borderRadius) || 0
        );
        ctx.fill();
      });
    };

    const render = () => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      const travelled = scrolled + idle;
      for (let i = 0; i < count; i += 1) {
        const p = projectParticle(i, travelled, width, height);
        if (!p) continue;
        const color = i % 6 === 5 ? 3 : i % 3;
        const sprite = sprites[color];
        if (!sprite) continue;

        // A short tail pointing back to where it came from, only at speed
        const tail = Math.max(-0.35, Math.min(0.35, (speed * 0.018) / p.depth));
        if (Math.abs(tail) > 0.02) {
          const dx = -(p.x - width / 2) * tail;
          const dy = -(p.y - height / 2) * tail;
          const length = Math.hypot(dx, dy) || 1;
          const half = Math.max(0.5, p.radius * 0.24);
          const g = ctx.createLinearGradient(p.x, p.y, p.x + dx, p.y + dy);
          g.addColorStop(0, `rgba(${COLORS[color][1]},0.6)`);
          g.addColorStop(1, `rgba(${COLORS[color][1]},0)`);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(p.x - (dy / length) * half, p.y + (dx / length) * half);
          ctx.lineTo(p.x + dx, p.y + dy);
          ctx.lineTo(p.x + (dy / length) * half, p.y - (dx / length) * half);
          ctx.fill();
        }
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprite, p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
      }
      clearCovered();
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!prefersReducedMotion) idle += dt * IDLE_SPEED;
      const target = window.scrollY / FIELD_LENGTH_PX;
      const before = scrolled;
      scrolled += (target - scrolled) * (1 - Math.exp(-dt * 9));
      const settled = Math.abs(target - scrolled) < 0.0002;
      if (settled) scrolled = target;
      speed = settled ? 0 : (scrolled - before) / dt;
      const coveredBefore = covered;
      render();
      // Photos glide into place a little longer than the scrolling itself
      if (!prefersReducedMotion || !settled || covered !== coveredBefore) schedule();
    };

    const schedule = () => {
      if (rafId || document.hidden) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      schedule();
    };

    const onResize = () => {
      resize();
      render();
    };

    resize();
    render();
    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="scroll-particles"
      className="pointer-events-none fixed inset-0 z-[25] h-full w-full select-none"
      aria-hidden="true"
    />
  );
};
