import React, { useEffect, useRef, useState } from 'react';
import type { MotionValue } from 'framer-motion';
import { getLanding } from '../common/orbitPath';
import { useMotionTier } from '../../hooks/useMotionTier';
import { EARTH_DRIFT } from './earthDrift';
import { getEarthArc } from '../../camel-story/horizonSequence';
import { formatCountdown, getSessionStatus, MARKET_SESSIONS } from './marketSessions';

/** Places on the horizon, as shares of the screen width. */
const MARKERS = [
  { ...MARKET_SESSIONS.london, wide: 0.17, narrow: 0.13 },
  { ...MARKET_SESSIONS.tokyo, wide: 0.46, narrow: 0.38 },
  { ...MARKET_SESSIONS.sydney, wide: 0.75, narrow: 0.63 },
  { ...MARKET_SESSIONS.newYork, wide: 0.91, narrow: 0.87 },
];

const REFRESH_MS = 10_000;

interface SessionMarkersProps {
  /** The markers are visible while this part of the page is on screen. */
  sectionRef: React.RefObject<HTMLElement | null>;
  /** How far the four broker cards have come. Each city appears together with one card. */
  cardProgress: MotionValue<number>;
}

/** Four cities on the Earth's horizon with the time until their next trading session opens. */
export const SessionMarkers: React.FC<SessionMarkersProps> = ({ sectionRef, cardProgress }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const drift = EARTH_DRIFT[useMotionTier()];
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const markers = root.querySelectorAll<HTMLElement>('[data-session-marker]');

    const place = () => {
      const width = root.clientWidth || window.innerWidth;
      const height = root.clientHeight || window.innerHeight;
      const { peakY, radius } = getEarthArc(width, height);
      markers.forEach((el, i) => {
        const x = width * (width < 768 ? MARKERS[i].narrow : MARKERS[i].wide);
        const dx = x - width / 2;
        const surface = height - (peakY + radius - Math.sqrt(Math.max(0, radius ** 2 - dx ** 2)));
        el.style.left = `${x}px`;
        el.style.bottom = `${surface}px`;
        // Labels near the edges stand a little higher, where the Earth curves out of view
        el.style.setProperty('--stem', `${Math.max(14, height * (drift + 0.025) - surface)}px`);
      });
    };

    const fade = () => {
      const rect = sectionRef.current?.getBoundingClientRect();
      const height = window.innerHeight;
      let opacity = 0;
      if (rect) {
        const leaving = (rect.bottom - height * 0.72) / (height * 0.22);
        opacity = Math.min(1, Math.max(0, leaving));
      }
      const landings = MARKERS.map((_, i) => getLanding(cardProgress.get(), i, MARKERS.length));
      markers.forEach((el, i) => {
        el.style.opacity = landings[i].toFixed(3);
        el.style.transform = `translateY(${((1 - landings[i]) * 22).toFixed(1)}px)`;
      });
      if (titleRef.current) titleRef.current.style.opacity = landings[0].toFixed(3);
      root.style.opacity = opacity.toFixed(3);
      root.style.visibility = opacity === 0 || landings[0] === 0 ? 'hidden' : 'visible';
    };

    const onResize = () => {
      place();
      fade();
    };

    onResize();
    const stopFollowing = cardProgress.on('change', fade);
    window.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      stopFollowing();
      window.removeEventListener('scroll', fade);
      window.removeEventListener('resize', onResize);
    };
  }, [sectionRef, cardProgress, drift]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Next session times"
      data-testid="session-markers"
      className="pointer-events-none invisible absolute inset-0 z-[16] opacity-0"
    >
      {MARKERS.map((session) => {
        const status = getSessionStatus(session, now);
        return (
          <div key={session.city} data-session-marker className="absolute h-0 w-0">
            {/* Pin on the ground */}
            <span
              className={`absolute -left-[4px] -top-[4px] h-2 w-2 rounded-full ${
                status.open
                  ? 'bg-emerald-300 shadow-[0_0_10px_3px_rgba(52,211,153,0.75)]'
                  : 'bg-[#E6CCFF] shadow-[0_0_10px_3px_rgba(160,60,255,0.85)]'
              }`}
            />
            <span
              className={`absolute -left-px bottom-0 w-[2px] ${
                status.open ? 'bg-emerald-300/80' : 'bg-purple-400/80'
              }`}
              style={{ height: 'var(--stem)' }}
            />
            <div
              className="absolute left-0 -translate-x-1/2 whitespace-nowrap rounded-lg border border-purple-400/45 bg-[#0B0518]/90 px-2 py-1 text-center leading-tight shadow-[0_0_16px_rgba(139,32,255,0.3)] md:px-3"
              style={{ bottom: 'var(--stem)' }}
            >
              <div className="text-[11px] font-semibold text-white md:text-xs">{session.city}</div>
              <div
                className={`text-[11px] font-medium tabular-nums ${
                  status.open ? 'text-emerald-300' : 'text-purple-300'
                }`}
              >
                {status.open ? 'Open now' : `in ${formatCountdown(status.opensIn)}`}
              </div>
            </div>
          </div>
        );
      })}
      <div
        ref={titleRef}
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B0518]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-purple-200"
        // The Earth layer has moved down by this much when the section is on screen
        style={{ bottom: `calc(${drift * 100}% + 3px)` }}
      >
        Next session times
      </div>
    </div>
  );
};
