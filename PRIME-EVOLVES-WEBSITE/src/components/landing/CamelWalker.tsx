import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const CAMEL_ASPECT = 920 / 660;
const EARTH_ARC_HEIGHT_RATIO = 0.14;
// Transparent margin below the hooves inside the 920x660 camel frame (~11% of frame height)
const FOOT_BOTTOM_PADDING_RATIO = 0.11;

function supportsVp9Alpha(): boolean {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') {
    return true;
  }
  const ua = navigator.userAgent;
  const isSafari = /^((?!chrome|chromium|crios|android|edg|firefox).)*safari/i.test(ua);
  if (isSafari) return false;

  const video = document.createElement('video');
  const support = video.canPlayType('video/webm; codecs="vp9"');
  return support === 'probably' || support === 'maybe';
}

function getEarthHorizonAtX(
  centerX: number,
  viewportW: number,
  viewportH: number
): { fromBottom: number; slopeDeg: number } {
  const halfW = Math.max(1, viewportW * 0.5);
  const arcH = Math.max(1, viewportH * EARTH_ARC_HEIGHT_RATIO);
  const radius = (halfW * halfW + arcH * arcH) / (2 * arcH);
  const dx = centerX - halfW;

  if (Math.abs(dx) >= radius) {
    return { fromBottom: 0, slopeDeg: 0 };
  }

  const vertical = Math.sqrt(radius * radius - dx * dx);
  const fromBottom = Math.max(0, vertical - (radius - arcH));
  const slopeDeg = (Math.atan2(dx, vertical) * 180) / Math.PI;

  return { fromBottom, slopeDeg };
}

export const CamelWalker: React.FC = () => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const moverRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | HTMLImageElement | null>(null);
  const progressRef = useRef(0);

  const [useWebmAlpha, setUseWebmAlpha] = useState<boolean>(() => supportsVp9Alpha());
  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    const onVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !(media instanceof HTMLVideoElement) || !useWebmAlpha) return;

    media.muted = true;
    if (!isTabVisible) {
      media.pause();
    } else {
      void media.play().catch(() => {
        // Ignore autoplay restrictions in non-interactive test environments
      });
    }
  }, [isTabVisible, useWebmAlpha]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const walkDurationMs = (prefersReducedMotion ? 36 : 24) * 1000;
    let rafId = 0;
    let lastTime = performance.now();

    const updatePosition = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      if (isTabVisible) {
        progressRef.current = (progressRef.current + dt / walkDurationMs) % 1;
      }

      const mover = moverRef.current;
      const media = mediaRef.current;
      if (mover) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const boxH = media?.getBoundingClientRect().height || (vw >= 1024 ? 132 : vw >= 640 ? 112 : 84);
        const boxW = media?.getBoundingClientRect().width || boxH * CAMEL_ASPECT;
        const footPadding = boxH * FOOT_BOTTOM_PADDING_RATIO;

        // Enter cleanly from left edge and exit cleanly past right edge
        const startX = -boxW;
        const endX = vw;
        const x = startX + (endX - startX) * progressRef.current;
        const centerX = x + boxW * 0.5;

        const { fromBottom, slopeDeg } = getEarthHorizonAtX(centerX, vw, vh);
        const yOffset = Math.max(0, fromBottom - footPadding);

        mover.style.transform = `translate3d(${x.toFixed(2)}px, ${(-yOffset).toFixed(2)}px, 0) rotate(${slopeDeg.toFixed(2)}deg)`;
      }

      if (isTabVisible) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    };

    rafId = window.requestAnimationFrame(updatePosition);
    const onResize = () => updatePosition(performance.now());
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [isTabVisible, prefersReducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[15] overflow-visible select-none"
      aria-hidden="true"
    >
      <div
        ref={moverRef}
        className="inline-block will-change-transform"
        style={{
          transformOrigin: `50% ${100 - FOOT_BOTTOM_PADDING_RATIO * 100}%`,
        }}
      >
        {useWebmAlpha ? (
          <video
            ref={(el) => {
              mediaRef.current = el;
            }}
            src="/assets/videos/camel-walker-alpha.webm"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setUseWebmAlpha(false)}
            className="block h-[84px] w-auto object-contain sm:h-[112px] lg:h-[132px]"
            style={{
              aspectRatio: '920 / 660',
              background: 'transparent',
            }}
          />
        ) : (
          <img
            ref={(el) => {
              mediaRef.current = el;
            }}
            src="/assets/videos/camel-walker-alpha.webp"
            alt=""
            className="block h-[84px] w-auto object-contain sm:h-[112px] lg:h-[132px]"
            style={{
              aspectRatio: '920 / 660',
            }}
            loading="lazy"
            decoding="async"
          />
        )}
      </div>
    </div>
  );
};
