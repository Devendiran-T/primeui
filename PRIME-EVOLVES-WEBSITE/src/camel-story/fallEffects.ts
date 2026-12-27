import { cl, ss } from './camelFigures';
import { getEarthArc, type SequenceInfo } from './horizonSequence';

/**
 * Quiet light and shadow around the figures, in the colours of the site.
 * Everything is worked out from the scroll position, so it also plays backwards.
 */

const VIOLET = '139,32,255';
const LILAC = '205,150,255';

interface EffectFrame {
  width: number;
  height: number;
  fall: number;
  /** Seconds, for slow idle drift only. */
  clock: number;
  info: SequenceInfo;
}

/** Repeatable pseudo-random number between 0 and 1. */
const noise = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function softEllipse(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, rx: number, ry: number, angle: number, color: string, alpha: number
) {
  if (alpha <= 0.004 || rx <= 0 || ry <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(0.5, `rgba(${color},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function clipToSky(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const { peakY, radius } = getEarthArc(width, height);
  const edge = Math.asin(Math.min(1, width / 2 / radius));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, height);
  ctx.arc(width / 2, peakY + radius, radius, -Math.PI / 2 - edge, -Math.PI / 2 + edge);
  ctx.lineTo(width, 0);
  ctx.closePath();
  ctx.clip();
}

/** A few thin streaks of light left behind above him, like cloth and dust pulled along by the fall. */
function drawStreaks(ctx: CanvasRenderingContext2D, frame: EffectFrame, strength: number) {
  const { height, fall, clock, info } = frame;
  const [cx, cy] = info.rider;
  for (let i = 0; i < 7; i += 1) {
    const x = cx + ((i - 3) / 3) * height * 0.06 + (noise(i, 8) - 0.5) * height * 0.012;
    const sway = Math.sin(fall * 16 + clock * 0.7 + i * 1.7);
    const length = height * (0.1 + 0.13 * noise(i, 9)) * (0.85 + 0.15 * sway);
    const y = cy - height * 0.015;
    const g = ctx.createLinearGradient(0, y, 0, y - length);
    g.addColorStop(0, `rgba(${LILAC},0)`);
    g.addColorStop(0.25, `rgba(${LILAC},${strength * (0.18 + 0.2 * noise(i, 10))})`);
    g.addColorStop(1, `rgba(${VIOLET},0)`);
    ctx.strokeStyle = g;
    ctx.lineWidth = 1 + noise(i, 11);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * height * 0.006, y - length / 2, x, y - length);
    ctx.stroke();
  }
}

const lightStrength = (fall: number) => ss(0.08, 0.28, fall) * (1 - ss(0.8, 0.98, fall));

/** Darkness, a soft glow behind him and ground shadows. Call before the figures are drawn. */
export function drawEffectsBehind(ctx: CanvasRenderingContext2D, frame: EffectFrame) {
  const { width, height, fall, clock, info } = frame;
  const [cx, cy] = info.rider;
  const strength = lightStrength(fall);
  const { peakY, radius } = getEarthArc(width, height);

  if (strength > 0) {
    // The scene gets darker, least around him
    const shade = ctx.createRadialGradient(cx, cy, height * 0.12, cx, cy, Math.max(width, height) * 0.72);
    shade.addColorStop(0, `rgba(3,2,10,${0.12 * strength})`);
    shade.addColorStop(0.45, `rgba(3,2,10,${0.55 * strength})`);
    shade.addColorStop(1, `rgba(3,2,10,${0.82 * strength})`);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    clipToSky(ctx, width, height);
    ctx.globalCompositeOperation = 'lighter';
    // Soft violet glow, so his dark shape stands out
    softEllipse(ctx, cx, cy - height * 0.05, height * 0.26, height * 0.38, 0, VIOLET, 0.34 * strength);
    softEllipse(ctx, cx, cy - height * 0.02, height * 0.12, height * 0.2, 0, LILAC, 0.24 * strength);
    drawStreaks(ctx, frame, strength);
    // Small stars rushing up past him
    for (let i = 0; i < 26; i += 1) {
      const depth = 0.4 + noise(i, 3) * 0.6;
      const travel = (noise(i, 1) + (fall * 3.2 + clock * 0.05) * depth) % 1;
      const x = cx + (noise(i, 2) - 0.5) * height * 0.42;
      const y = height * (1 - travel);
      const near = 1 - Math.min(1, Math.abs(x - cx) / (height * 0.22));
      ctx.fillStyle = `rgba(${LILAC},${strength * depth * (0.2 + 0.5 * near) * Math.sin(Math.PI * travel)})`;
      ctx.fillRect(x, y, 1.4 * depth, height * 0.028 * depth);
    }
    ctx.restore();
  }

  // Shadows on the ground: his grows as he comes closer, the camel's walks along with it
  const size = info.scale;
  if (info.riderOnFoot) {
    const near = ss(0.6, 1, fall);
    softEllipse(ctx, width / 2, peakY + 5 * size, (150 - 85 * near) * size, (20 - 7 * near) * size, 0, '2,0,8', 0.85 * near);
  }
  if (info.camelAngle !== null) {
    const a = info.camelAngle;
    softEllipse(
      ctx,
      width / 2 + radius * Math.sin(a), peakY + radius - radius * Math.cos(a) + 5 * size,
      150 * size, 17 * size, a, '2,0,8', 0.8
    );
  }
}

/** The puff of dust at the landing. Call after the figures. */
export function drawEffectsInFront(ctx: CanvasRenderingContext2D, frame: EffectFrame) {
  const { width, height, fall, info } = frame;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const puff = cl(info.sinceLanding / 1.6);
  if (fall >= 1 && puff < 1) {
    const { peakY } = getEarthArc(width, height);
    const out = 1 - (1 - puff) ** 3;
    for (let i = 0; i < 16; i += 1) {
      const side = i % 2 ? 1 : -1;
      const x = width / 2 + side * (12 + noise(i, 5) * 95 * out) * info.scale;
      const y = peakY - noise(i, 6) * 34 * out * info.scale;
      const r = (7 + 16 * out * noise(i, 7)) * info.scale;
      softEllipse(ctx, x, y, r, r, 0, LILAC, 0.34 * (1 - puff) * ss(0, 0.06, puff));
    }
  }
  ctx.restore();
}
