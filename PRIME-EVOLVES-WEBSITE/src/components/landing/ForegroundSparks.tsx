import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

interface SparkParticle {
  x: number;
  y: number;
  z: number; // 0.2 (distant) .. 1.0 (close foreground)
  vx: number;
  vy: number;
  vz: number;
  size: number;
  alpha: number;
  hueIndex: number;
  kind: 'ember' | 'streak' | 'bolt';
  phase: number;
  zigSeed: number;
}

const PALETTE = [
  '155, 70, 255',   // Electric purple #9B46FF
  '180, 76, 255',   // Bright violet #B44CFF
  '124, 58, 237',   // Deep violet #7C3AED
  '215, 158, 255',  // Bright lavender #D79EFF
  '243, 232, 255',  // White-purple highlight #F3E8FF
];

function createParticle(width: number, height: number, randomY = true): SparkParticle {
  const z = 0.22 + Math.random() * 0.78;
  const roll = Math.random();
  const kind: SparkParticle['kind'] =
    roll > 0.84 ? 'bolt' : roll > 0.45 ? 'streak' : 'ember';

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : height + 10,
    z,
    vx: (Math.random() - 0.5) * (0.28 + z * 0.45),
    vy: -(0.18 + z * 0.55 + Math.random() * 0.25),
    vz: 0.0008 + Math.random() * 0.0018,
    size: (kind === 'ember' ? 1.1 : 1.4) + z * 2.1,
    alpha: 0.25 + z * 0.55,
    hueIndex: Math.random() > 0.86 ? 4 : Math.floor(Math.random() * 4),
    kind,
    phase: Math.random() * Math.PI * 2,
    zigSeed: Math.random() * 10,
  };
}

/**
 * Dedicated transparent foreground canvas rendering 3D-depth electric-purple sparks,
 * floating embers, and short lightning-like trails above page content.
 * Scroll velocity (including reverse scroll) modulates speed and intensity.
 */
export const ForegroundSparks: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const motionScale = prefersReducedMotion ? 0.35 : 1;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const getTargetCount = (w: number) => (w < 768 ? 28 : w < 1280 ? 48 : 68);
    let particles: SparkParticle[] = Array.from({ length: getTargetCount(width) }, () =>
      createParticle(width, height, true)
    );

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetCount(width);
      if (particles.length < target) {
        while (particles.length < target) {
          particles.push(createParticle(width, height, true));
        }
      } else if (particles.length > target) {
        particles = particles.slice(0, target);
      }
    };

    resize();

    let lastScrollY = window.scrollY;
    let scrollVelocity = 0; // signed: + scrolling down, - scrolling up

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      // Clamp extreme jumps while preserving fast vs slow scroll feel
      const clamped = Math.max(-180, Math.min(180, delta));
      scrollVelocity = scrollVelocity * 0.45 + clamped * 0.55;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      // Smoothly decay scroll velocity back to gentle floating state
      scrollVelocity *= Math.pow(0.9, dt);
      if (Math.abs(scrollVelocity) < 0.05) scrollVelocity = 0;

      const absSpeed = Math.min(1, Math.abs(scrollVelocity) / 48) * motionScale;
      const scrollBoost = (1 + absSpeed * 3.4) * motionScale;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.phase += 0.04 * dt;

        // Gentle 3D approach towards viewer
        p.z += p.vz * dt * (1 + absSpeed * 1.5);
        if (p.z > 1.05) {
          particles[i] = createParticle(width, height, true);
          particles[i].z = 0.22;
          continue;
        }

        // Scroll direction shifts vertical spark trajectory naturally
        const scrollShiftY = -scrollVelocity * (0.14 + p.z * 0.34) * dt * 0.28;
        const swayX = Math.sin(p.phase + p.zigSeed) * (0.22 + p.z * 0.25);

        p.x += (p.vx * scrollBoost + swayX) * dt;
        p.y += p.vy * scrollBoost * dt + scrollShiftY;

        // Wrap around viewport edges cleanly
        if (p.y < -28) p.y = height + 24;
        else if (p.y > height + 28) p.y = -24;
        if (p.x < -28) p.x = width + 24;
        else if (p.x > width + 28) p.x = -24;

        const color = PALETTE[p.hueIndex];
        const flicker = 0.78 + 0.22 * Math.sin(p.phase * 2.3);
        const alpha = Math.min(0.92, p.alpha * flicker * (0.75 + absSpeed * 0.45));
        const radius = p.size * (0.75 + p.z * 0.5);

        if (p.kind === 'ember') {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 3.2);
          grad.addColorStop(0, `rgba(${color}, ${alpha})`);
          grad.addColorStop(0.35, `rgba(${color}, ${alpha * 0.42})`);
          grad.addColorStop(1, `rgba(${color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'streak') {
          const len = (6 + p.z * 12) * (1 + absSpeed * 2.1);
          const dirY = scrollVelocity < -4 ? 1 : -1;
          ctx.strokeStyle = `rgba(${color}, ${alpha * 0.85})`;
          ctx.lineWidth = Math.max(0.8, radius * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 6, p.y - dirY * len);
          ctx.stroke();

          ctx.fillStyle = `rgba(243, 232, 255, ${alpha * 0.9})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Short lightning-like electrical trail
          const segs = 3;
          const stepY = (5 + p.z * 7) * (1 + absSpeed * 1.4);
          const dirY = scrollVelocity < -4 ? -1 : 1;
          ctx.strokeStyle = `rgba(${color}, ${alpha * 0.9})`;
          ctx.lineWidth = Math.max(0.9, radius * 0.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          let cx = p.x;
          let cy = p.y;
          ctx.moveTo(cx, cy);
          for (let s = 1; s <= segs; s += 1) {
            cx += Math.sin(p.phase * 3 + s * 2.1 + p.zigSeed) * (3 + p.z * 4);
            cy += dirY * stepY;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="foreground-sparks"
      className="pointer-events-none fixed inset-0 z-30"
      aria-hidden="true"
    />
  );
};
