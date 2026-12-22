import { useLayoutEffect, type RefObject } from 'react';

interface OrbitGeometry {
  /** Orbit radius in px. */
  radius: number;
  /** Orbit tilt towards the viewer in degrees; lifts the far boxes above the front one. */
  tilt: number;
  /** Perspective distance in px. Smaller = stronger depth. */
  perspective: number;
}

const TAU = Math.PI * 2;
/** Full turns completed while the stage is pinned. */
const TURNS = 1;
/** Time constant (ms) of the easing that smooths out stepped mouse-wheel input. */
const SMOOTHING_MS = 80;
/** Extra shrink of the farthest box, on top of the natural perspective shrink. */
const DEPTH_SCALE = 0.06;
const MIN_OPACITY = 0.5;
const MAX_YAW_DEG = 24;

function getGeometry(stageWidth: number): OrbitGeometry {
  if (stageWidth < 560) return { radius: 145, tilt: 66, perspective: 900 };
  if (stageWidth < 960) return { radius: stageWidth * 0.36, tilt: 32, perspective: 1100 };
  return { radius: Math.min(stageWidth * 0.36, 440), tilt: 17, perspective: 1300 };
}

/**
 * Places the existing children of `stageRef` evenly on a tilted 3D circle and rotates
 * them with the page scroll. `trackRef` is the tall section the sticky stage is pinned in.
 * Only styles are touched: no element is created, moved or cloned.
 */
export function useScrollOrbit(
  trackRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLElement | null>,
  enabled: boolean
): void {
  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!enabled || !track || !stage) return;

    const boxes = Array.from(stage.children) as HTMLElement[];
    let geometry = getGeometry(stage.clientWidth);
    let scrollRange = 1;
    let current = 0;
    let lastTime = 0;
    let rafId = 0;
    let disposed = false;

    const getTargetAngle = () => (window.scrollY / scrollRange) * TURNS * TAU;

    const render = () => {
      const { radius, tilt, perspective } = geometry;
      const tiltRad = (tilt * Math.PI) / 180;

      boxes.forEach((box, index) => {
        const angle = (index / boxes.length) * TAU - current;
        const sin = Math.sin(angle);
        // 0 = nearest point of the orbit, 1 = farthest
        const depth = (1 - Math.cos(angle)) / 2;
        const travel = depth * radius * 2;

        const x = sin * radius;
        const y = -travel * Math.sin(tiltRad);
        const z = -travel * Math.cos(tiltRad);

        box.style.transform =
          `perspective(${perspective}px) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) ` +
          `rotateY(${(sin * MAX_YAW_DEG).toFixed(2)}deg) scale(${(1 - depth * DEPTH_SCALE).toFixed(4)})`;
        box.style.opacity = (1 - depth * (1 - MIN_OPACITY)).toFixed(3);
        box.style.zIndex = String(Math.round((1 - depth) * 100));
      });
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(64, now - lastTime) : 16;
      lastTime = now;
      const target = getTargetAngle();
      current += (target - current) * (1 - Math.exp(-dt / SMOOTHING_MS));

      if (Math.abs(target - current) < 0.0005) {
        current = target;
        rafId = 0;
        lastTime = 0;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
      render();
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const measure = () => {
      geometry = getGeometry(stage.clientWidth);
      const stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      const trackPadding = parseFloat(window.getComputedStyle(track).paddingBottom) || 0;
      const trackBottom = track.getBoundingClientRect().bottom + window.scrollY - trackPadding;
      // Scroll position at which the sticky stage reaches the end of its track
      scrollRange = Math.max(1, trackBottom - stage.offsetHeight - stickyTop);
      current = getTargetAngle();
      render();
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    // Web fonts load late and can shift the track down
    void document.fonts?.ready.then(() => {
      if (stage.isConnected && !disposed) measure();
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      boxes.forEach((box) => {
        box.style.transform = '';
        box.style.opacity = '';
        box.style.zIndex = '';
      });
    };
  }, [trackRef, stageRef, enabled]);
}
