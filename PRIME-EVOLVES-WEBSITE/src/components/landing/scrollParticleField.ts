/**
 * A field of small lights that the visitor flies through while scrolling.
 * Positions depend only on the distance travelled, so scrolling back plays it backwards.
 */

export interface ProjectedParticle {
  x: number;
  y: number;
  /** Radius of the glow in CSS pixels. */
  radius: number;
  alpha: number;
  /** 1 = far away, 0 = right at the viewer's face. */
  depth: number;
}

/** Closest distance at which a light is still drawn. */
const NEAREST = 0.045;

const noise = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const fade = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** `travelled` is measured in lengths of the whole field: 1 = every light has passed once. */
export function projectParticle(
  index: number,
  travelled: number,
  width: number,
  height: number
): ProjectedParticle | null {
  const position = noise(index, 1) - travelled;
  const round = Math.floor(position);
  const depth = position - round;
  if (depth < NEAREST) return null;

  // Every round uses a new direction, so the same light never comes twice
  const seed = index + round * 131;
  const angle = noise(seed, 2) * Math.PI * 2;
  const away = 0.05 + 0.95 * noise(seed, 3) ** 1.5;
  const x = width / 2 + (Math.cos(angle) * away * width * 0.62) / depth;
  const y = height / 2 + (Math.sin(angle) * away * height * 0.62) / depth;

  const radius = Math.min(height * 0.13, (1.9 + 2.3 * noise(seed, 4)) / depth ** 1.05 + 1.2);
  if (x < -radius || x > width + radius || y < -radius || y > height + radius) return null;

  // Distant lights stay dim, so text beneath them remains easy to read
  const near = 1 - 0.55 * fade(0.3, 0.6, depth);
  const alpha = near * fade(1, 0.8, depth) * fade(NEAREST, 0.13, depth) * (0.55 + 0.45 * noise(seed, 5));
  return { x, y, radius, alpha, depth };
}
