/**
 * Path of a card that comes from far away, circles once around the visitor like a carousel
 * (left, close in front, right, back) and then settles in its own place in the grid.
 */

export interface OrbitPose {
  /** Offset of the card's centre from its place in the grid, in pixels. */
  x: number;
  y: number;
  scale: number;
  rotateY: number;
  opacity: number;
  /** Higher = closer to the visitor. */
  layer: number;
}

export interface OrbitSlot {
  /** Centre of the card's place, measured from the centre of the orbit. */
  x: number;
  y: number;
}

/** How far each card follows behind the one before it. */
const STAGGER = 0.1;
/** Part of a card's own journey spent circling; the rest is the landing. */
const CIRCLE_SHARE = 0.74;
const TURN = Math.PI * 1.86;
const PERSPECTIVE = 1000;

export const LANDED: OrbitPose = { x: 0, y: 0, scale: 1, rotateY: 0, opacity: 1, layer: 0 };

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A card's own journey: 0 = not started, 1 = in its place. */
function getJourney(progress: number, index: number, total: number): number {
  const span = 1 - STAGGER * (total - 1);
  return Math.min(1, Math.max(0, (progress - index * STAGGER) / span));
}

/** How far a card has settled into its place, 0..1. */
export function getLanding(progress: number, index: number, total: number): number {
  return smooth(CIRCLE_SHARE, 1, getJourney(progress, index, total));
}

export function getOrbitPose(
  progress: number,
  index: number,
  total: number,
  slot: OrbitSlot,
  viewportWidth: number
): OrbitPose {
  const t = getJourney(progress, index, total);
  if (t >= 1) return LANDED;

  // Angle 0 is the far side of the circle
  const angle = TURN * Math.min(1, t / 0.86);
  const depth = -1250 - 1600 * Math.cos(angle);
  const ringScale = PERSPECTIVE / (PERSPECTIVE - depth);
  const ringX = -Math.sin(angle) * Math.min(1250, viewportWidth * 0.95) * ringScale;
  const ringY = -Math.cos(angle) * 42 * ringScale - 46 * (1 - ringScale);

  const landing = getLanding(progress, index, total);
  return {
    x: mix(ringX - slot.x, 0, landing),
    // Rises a little on the way to its place, so it settles from above
    y: mix(ringY - slot.y, 0, landing) - 26 * Math.sin(Math.PI * landing),
    scale: mix(ringScale, 1, landing),
    rotateY: mix(Math.sin(angle) * 58, 0, landing),
    opacity: smooth(0, 0.07, t),
    layer: Math.round(mix(ringScale, 1, landing) * 100),
  };
}
