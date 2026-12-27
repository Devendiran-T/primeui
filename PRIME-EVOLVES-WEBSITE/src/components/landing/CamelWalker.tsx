import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const CAMEL_ASPECT = 920 / 660;
const EARTH_ARC_HEIGHT_RATIO = 0.14;
// Transparent margin below the hooves inside the 920x660 camel frame (~11% of frame height)
const FOOT_BOTTOM_PADDING_RATIO = 0.11;
// Clip-path hiding the baked-in rider above the saddle while the camel walks from left -> center
const RIDERLESS_CLIP = 'polygon(0% 45%, 54% 45%, 54% 0%, 100% 0%, 100% 100%, 0% 100%)';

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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const CamelWalker: React.FC = () => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const moverRef = useRef<HTMLDivElement | null>(null);
  const riderRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | HTMLImageElement | null>(null);
  const applySequenceRef = useRef<(() => void) | null>(null);

  // Scroll & sequence refs
  const scrollFallProgressRef = useRef(0); // 0 at top -> 1 once rider lands on Earth center
  const walkProgressRef = useRef(0); // 0 = left edge -> 0.5 = center -> 1.05 = right exit
  const climbProgressRef = useRef(0); // 0 -> 1 while camel pauses at center for rider climb
  const hasStartedWalkRef = useRef(false);

  const [useWebmAlpha, setUseWebmAlpha] = useState<boolean>(() => supportsVp9Alpha());
  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [sequenceStarted, setSequenceStarted] = useState<boolean>(false);
  const [riderSeated, setRiderSeated] = useState<boolean>(false);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Track scroll to drive Stage 1 (man falling) and Stage 2–5 activation
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleScroll = () => {
      const sy = window.scrollY;
      // Smoothly fall from scrollY 10px -> 260px
      const fall = clamp01((sy - 10) / 250);
      scrollFallProgressRef.current = fall;

      if (sy > 12 && !hasStartedWalkRef.current) {
        hasStartedWalkRef.current = true;
        walkProgressRef.current = 0;
        climbProgressRef.current = 0;
        setRiderSeated(false);
        setSequenceStarted(true);
      } else if (sy <= 8 && hasStartedWalkRef.current) {
        // Returned cleanly to top of Section 01 -> reset sequence
        hasStartedWalkRef.current = false;
        walkProgressRef.current = 0;
        climbProgressRef.current = 0;
        setRiderSeated(false);
        setSequenceStarted(false);
      }
      applySequenceRef.current?.();
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = isTabVisible && sequenceStarted;

  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !(media instanceof HTMLVideoElement) || !useWebmAlpha) return;

    media.muted = true;
    const tryPlay = () => {
      if (isActive && !(walkProgressRef.current >= 0.5 && climbProgressRef.current < 1)) {
        void media.play().catch(() => {
          // Ignore autoplay restrictions in non-interactive test environments
        });
      }
    };

    if (!isActive) {
      media.pause();
    } else {
      tryPlay();
      media.addEventListener('canplay', tryPlay);
    }

    return () => {
      media.removeEventListener('canplay', tryPlay);
    };
  }, [isActive, useWebmAlpha]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const walkDurationMs = (prefersReducedMotion ? 20 : 12) * 1000;
    const climbDurationMs = prefersReducedMotion ? 600 : 900;
    let rafId = 0;
    let lastTime = performance.now();

    const applySequence = () => {
      const container = containerRef.current;
      const mover = moverRef.current;
      const riderEl = riderRef.current;
      const media = mediaRef.current;
      if (!mover || !riderEl) return;

      const vw = container?.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const boxH = media?.getBoundingClientRect().height || (vw >= 1024 ? 132 : vw >= 640 ? 112 : 84);
      const boxW = media?.getBoundingClientRect().width || boxH * CAMEL_ASPECT;
      const footPadding = boxH * FOOT_BOTTOM_PADDING_RATIO;

      const fall = scrollFallProgressRef.current;
      const walk = walkProgressRef.current;
      const climb = climbProgressRef.current;

      // 1. Position the falling/standing/climbing rider
      const earthPeak = getEarthHorizonAtX(vw * 0.5, vw, vh).fromBottom;
      const startDropFromBottom = vh * 0.72; // Hero logo level
      const riderHeight = boxH * 0.52;

      if (walk < 0.5) {
        // Stage 1–3: Rider falls smoothly onto Earth center peak and waits
        const easeFall = 1 - Math.pow(1 - fall, 3);
        const currentFromBottom =
          startDropFromBottom + (earthPeak - startDropFromBottom) * easeFall;
        const tilt = (1 - easeFall) * -14;

        riderEl.style.opacity = sequenceStarted ? '1' : '0';
        riderEl.style.height = `${riderHeight.toFixed(1)}px`;
        riderEl.style.transform = `translate3d(-50%, ${(-currentFromBottom).toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      } else if (climb < 1) {
        // Stage 4: At exact center, rider climbs onto the camel's back
        const easeClimb = climb * (2 - climb);
        const saddleOffset = boxH * 0.34 * easeClimb;
        const riderOpacity = climb > 0.8 ? clamp01(1 - (climb - 0.8) / 0.2) : 1;

        riderEl.style.opacity = String(riderOpacity);
        riderEl.style.height = `${riderHeight.toFixed(1)}px`;
        riderEl.style.transform = `translate3d(-50%, ${(-(earthPeak + saddleOffset)).toFixed(2)}px, 0) rotate(${(easeClimb * 4).toFixed(2)}deg)`;
      } else {
        // Stage 5: Rider is seated on the camel (rendered inside the walking camel video)
        riderEl.style.opacity = '0';
      }

      // 2. Position the walking camel along the Earth's curved horizon
      if (!sequenceStarted || fall < 0.65) {
        mover.style.opacity = '0';
        mover.style.transform = `translate3d(${(-boxW).toFixed(2)}px, 0px, 0)`;
        return;
      }

      const startX = -boxW;
      const endX = vw;
      const x = startX + (endX - startX) * walk;
      const centerX = x + boxW * 0.5;

      const { fromBottom, slopeDeg } = getEarthHorizonAtX(centerX, vw, vh);
      const yOffset = Math.max(0, fromBottom - footPadding);

      mover.style.opacity = '1';
      mover.style.transform = `translate3d(${x.toFixed(2)}px, ${(-yOffset).toFixed(2)}px, 0) rotate(${slopeDeg.toFixed(2)}deg)`;
    };

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      if (isActive && scrollFallProgressRef.current >= 0.65) {
        const media = mediaRef.current;

        if (walkProgressRef.current < 0.5) {
          // Stage 3: Walk from left -> exact center
          walkProgressRef.current = Math.min(0.5, walkProgressRef.current + dt / walkDurationMs);
        } else if (climbProgressRef.current < 1) {
          // Stage 4: Pause briefly at center while rider climbs onto camel's back
          if (media instanceof HTMLVideoElement && !media.paused) {
            media.pause();
          }
          climbProgressRef.current = Math.min(1, climbProgressRef.current + dt / climbDurationMs);
          if (climbProgressRef.current >= 0.85) {
            setRiderSeated((prev) => (prev ? prev : true));
          }
        } else {
          // Stage 5: Continue walking with seated rider toward right exit
          if (media instanceof HTMLVideoElement && media.paused) {
            void media.play().catch(() => {});
          }
          walkProgressRef.current = Math.min(1.05, walkProgressRef.current + dt / walkDurationMs);
        }
      }

      applySequence();

      if (isActive && walkProgressRef.current < 1.05) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    applySequenceRef.current = applySequence;
    applySequence();
    if (isActive) {
      rafId = window.requestAnimationFrame(tick);
    }

    const onResize = () => applySequence();
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      applySequenceRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [isActive, prefersReducedMotion, sequenceStarted]);

  return (
    <div
      ref={containerRef}
      data-testid="earth-camel-walker"
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-[15] overflow-visible select-none ${
        sequenceStarted ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      {/* Falling / Standing / Climbing Rider */}
      <div
        ref={riderRef}
        data-testid="camel-sequence-rider"
        className="pointer-events-none absolute bottom-0 left-1/2 z-[16] will-change-transform"
        style={{ opacity: 0 }}
      >
        <img
          src="/assets/logo/camel-rider-stand.png"
          alt=""
          className="h-full w-auto object-contain"
        />
      </div>

      {/* Walking Camel (riderless clip-path until center, full seated rider after climb) */}
      <div
        ref={moverRef}
        data-testid="camel-sequence-walker"
        className="inline-block transition-opacity duration-300 will-change-transform"
        style={{
          opacity: 0,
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
            preload="auto"
            onError={() => setUseWebmAlpha(false)}
            className="block h-[84px] w-auto object-contain sm:h-[112px] lg:h-[132px]"
            style={{
              aspectRatio: '920 / 660',
              background: 'transparent',
              clipPath: riderSeated ? 'none' : RIDERLESS_CLIP,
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
              clipPath: riderSeated ? 'none' : RIDERLESS_CLIP,
            }}
            loading="eager"
            decoding="async"
          />
        )}
      </div>
    </div>
  );
};
