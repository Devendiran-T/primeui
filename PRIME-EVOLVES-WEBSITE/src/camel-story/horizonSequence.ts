import { cl, lerp, ss, type CamelFigures, type CamelPose, type Matrix, type RiderPose } from './camelFigures';

/** Height of the Earth's arc as a share of the viewport height. Must match EarthHorizon. */
export const EARTH_ARC_HEIGHT_RATIO = 0.14;
/** Half step length of the walking camel, in logo units. */
const STRIDE = 44;
const STEPS_PER_SECOND = 1.15;
/** Seconds from "camel has stopped" until it walks on with the man on its back. */
const MOUNT_SECONDS = 3.1;
/** Where the man and the camel meet, as a share of the screen width from the camel's side. */
const MEET_AT = 0.3;
/** The man's walk towards the camel: logo units per second and per two steps. */
const MAN_SPEED = 100;
const MAN_CYCLE = 146;
/** The camel's nose in logo units ahead of and above its feet, with a little room to spare. */
const NOSE = { ahead: 212, above: 170 };
/** Leg length in logo units and largest leg swing in radians. Must match the rider in camelFigures. */
const MAN_LEG = 82;
const MAN_SWING = 0.46;
/** The man's saddle point and foot level in logo units. */
const SEAT = { x: 332, y: 235 };
const FOOT_Y = 349;

/** He floats down between these two heights before the final drop, as shares of the viewport height. */
const FLOAT_FROM = 0.3;
const FLOAT_TO = 0.6;

export interface HeroLogoPlacement {
  /** Centre of the hero logo, in stage pixels. */
  x: number;
  y: number;
  /** Pixels per logo unit. */
  scale: number;
}

export interface SequenceFrame {
  width: number;
  height: number;
  /** 0 = the man sits on the hero logo, 1 = he stands on the Earth. */
  fall: number;
  /** Story seconds since the camel started walking, or null while it is still off screen. */
  walkTime: number | null;
  /** Seconds since scrolling started. Only drives cloth and idle movement. */
  clock: number;
  hero: HeroLogoPlacement;
}

/** What was drawn where, for light and shadows. */
export interface SequenceInfo {
  scale: number;
  rider: [number, number];
  riderOnFoot: boolean;
  /** Where he stands on the globe, measured from the top. */
  riderAngle: number;
  camelAngle: number | null;
  /** Story seconds since he landed. */
  sinceLanding: number;
}

export function getEarthArc(width: number, height: number) {
  const half = Math.max(1, width / 2);
  const arc = Math.max(1, height * EARTH_ARC_HEIGHT_RATIO);
  return { peakY: height - arc, radius: (half * half + arc * arc) / (2 * arc) };
}

/** Constant speed from a to b with soft start and stop. */
function cruise(t: number, a: number, b: number, total: number, easeIn: number, easeOut: number) {
  const v = (b - a) / (total - easeIn / 2 - easeOut / 2);
  const u = cl(t, 0, total);
  let s = u < easeIn ? (v * u * u) / (2 * easeIn) : (v * easeIn) / 2 + v * (u - easeIn);
  const x = u - (total - easeOut);
  if (x > 0) s -= (v * x * x) / (2 * easeOut);
  return a + s;
}

function getPlan(width: number, height: number) {
  const { peakY, radius } = getEarthArc(width, height);
  const scale = cl(height * 0.00056, 0.3, 0.62) * (width < 640 ? 0.72 : 1);
  const cycle = (2 * STRIDE * scale) / 0.62;
  const speed = cycle * STEPS_PER_SECOND;
  // Far enough round the globe that the whole camel is off screen.
  const edge = Math.min(1, (width / 2 + 215 * scale) / radius);
  const outside = edge >= 1 ? Math.PI / 2 : Math.asin(edge);
  // The camel sets off with its nose just outside the edge of the screen, so it is seen coming at once.
  const noseAhead = NOSE.ahead * scale;
  const noseRadius = radius + NOSE.above * scale;
  const enter =
    Math.asin(Math.min(1, width / 2 / Math.hypot(noseRadius, noseAhead))) +
    Math.atan2(noseAhead, noseRadius);
  // The man walks to the meeting point, and the camel stops beside him there.
  const meet = -Math.asin(Math.min(1, ((0.5 - MEET_AT) * width) / radius));
  const walkLength = -meet * radius;
  const stop = meet + (14 * scale) / radius;
  const secondsIn = ((enter + stop) * radius) / speed + 0.6;
  const secondsOut = ((outside - stop) * radius) / speed + 0.55;
  // He arrives together with the camel.
  const walkEnd = secondsIn - 0.1;
  const walkStart = Math.max(0.9, walkEnd - walkLength / (MAN_SPEED * scale) - 0.4);
  return {
    peakY, radius, scale, cycle, outside, enter, stop, secondsIn, secondsOut, meet, walkStart, walkEnd,
  };
}

/** Share of the scroll distance for each part: they walk to each other, he climbs on, they ride away. */
const ARRIVE_SHARE = 0.3;
const MOUNT_SHARE = 0.3;

/** Turns scroll progress (0 = the man has landed, 1 = they have ridden out of view) into story seconds. */
export function getWalkTime(progress: number, width: number, height: number) {
  const { secondsIn, secondsOut } = getPlan(width, height);
  const p = cl(progress);
  if (p < ARRIVE_SHARE) return (p / ARRIVE_SHARE) * secondsIn;
  const mount = (p - ARRIVE_SHARE) / MOUNT_SHARE;
  if (mount < 1) return secondsIn + mount * MOUNT_SECONDS;
  const ride = (p - ARRIVE_SHARE - MOUNT_SHARE) / (1 - ARRIVE_SHARE - MOUNT_SHARE);
  return secondsIn + MOUNT_SECONDS + ride * secondsOut;
}

/** Draws one frame: the man falls, he and the camel walk to each other, it kneels, he climbs on, they ride away. */
export function drawSequence(figures: CamelFigures, frame: SequenceFrame): SequenceInfo {
  const { TR, ap, mul } = figures;
  const { width, height, fall, clock, hero } = frame;
  const plan = getPlan(width, height);
  const { scale, radius } = plan;
  const cx = width / 2;
  const onEarth = (angle: number, x: number, y: number, lift = 0, flip = 1): Matrix => {
    const r = radius + lift;
    return TR(
      cx + r * Math.sin(angle),
      plan.peakY + radius - r * Math.cos(angle),
      x,
      y,
      angle,
      scale * flip,
      scale
    );
  };

  const riderPose: RiderPose = {
    seat: 0, phase: 0, amp: 0, gait: 1, flail: 0, tog: 0, lift: 0,
    flap: 0.1 + 0.1 * Math.sin(clock * 1.7),
    ft: clock * 5,
  };
  let riderMatrix: Matrix;

  const info: SequenceInfo = {
    scale,
    rider: [cx, height * FLOAT_TO],
    riderOnFoot: true,
    riderAngle: 0,
    camelAngle: null,
    sinceLanding: frame.walkTime ?? 0,
  };

  if (fall < 1) {
    // He slips off backwards, floats down on his back, then turns upright and lands on his feet.
    const from = ap(TR(hero.x, hero.y, 383, 290, 0, hero.scale), SEAT.x, SEAT.y);
    const toY = plan.peakY - (FOOT_Y - SEAT.y) * scale;
    const floatY = height * lerp(FLOAT_FROM, FLOAT_TO, cl(fall / 0.8));
    const floating = ss(0.03, 0.2, fall) * (1 - ss(0.72, 0.95, fall));
    const drop = cl((fall - 0.62) / 0.38);
    const x = lerp(from[0], cx, ss(0, 0.22, fall));
    const y = lerp(lerp(from[1], floatY, ss(0, 0.22, fall)), toY, drop * drop * (1.6 - 0.6 * drop));
    riderPose.seat = 1 - ss(0, 0.06, fall);
    riderPose.tog = 1 - ss(0, 0.04, fall);
    riderPose.sprawl = floating;
    riderPose.flap = lerp(riderPose.flap, 0.9 + 0.25 * Math.sin(fall * 40 + clock * 3), floating);
    riderPose.flail = floating * 0.28 * Math.sin(fall * 24 + clock * 1.6);
    riderPose.ft = fall * 60 + clock * 5;
    riderMatrix = TR(
      x,
      y,
      SEAT.x,
      SEAT.y,
      floating * (-1.38 + 0.2 * Math.sin(fall * 15 + clock * 0.6)),
      lerp(lerp(hero.scale, scale * 1.3, ss(0, 0.22, fall)), scale, ss(0.72, 1, fall))
    );
    info.rider = [x, y];
    figures.rider(riderMatrix, riderPose);
    // A dark figure against the light
    figures.shade(width, height, floating * 0.35);
    return info;
  } else {
    riderMatrix = onEarth(0, SEAT.x, FOOT_Y, 0.6 * Math.sin(clock * 2.1) * scale);
  }

  if (frame.walkTime === null) {
    figures.rider(riderMatrix, riderPose);
    return info;
  }

  const t = frame.walkTime;
  // Seconds relative to the moment the camel stops next to the man.
  const u = t - plan.secondsIn;
  const riding = u >= MOUNT_SECONDS;
  const travelled = riding
    ? cruise(u - MOUNT_SECONDS, 0, plan.outside - plan.stop, plan.secondsOut, 1.1, 0.01)
    : cruise(t, -plan.enter - plan.stop, 0, plan.secondsIn, 0.01, 1.2);
  const phase = (travelled * radius) / plan.cycle;
  const walking = riding ? ss(MOUNT_SECONDS, MOUNT_SECONDS + 0.8, u) : 1 - ss(-0.9, -0.05, u);
  const kneel = ss(0.05, 0.95, u) * (1 - ss(1.9, 2.9, u));
  const landed = u - 1.85; // the man has just sat down
  const settle = landed > 0 ? Math.exp(-landed * 4.5) : 0;

  const camelPose: CamelPose = {
    phase,
    amp: walking,
    ground: 1,
    air: 0,
    stride: STRIDE,
    curve: radius / scale,
    drop: 47 * kneel - 4 * Math.sin(landed * 9) * settle,
    pitch:
      0.13 * (ss(0, 0.4, u) - ss(0.4, 0.95, u)) - 0.1 * (ss(1.85, 2.3, u) - ss(2.4, 2.9, u)),
    neck: 0.1 * kneel,
    tail: 0.05 * Math.sin(clock * 1.9) + 0.1 * Math.sin(phase * 2 * Math.PI) * walking,
    saddle: 1 - ss(1.35, 1.75, u),
  };
  const camelMatrix = onEarth(plan.stop + travelled, 365, 456);
  info.camelAngle = plan.stop + travelled;
  const camelBody = figures.camel(camelMatrix, camelPose);

  if (landed >= 0) {
    // Seated: he moves with the camel's body.
    riderPose.seat = 1;
    riderPose.tog = 1;
    riderPose.amp = 0.15 + walking * 0.5;
    riderPose.flap = 0.16 * walking + 0.05 * Math.sin(clock * 1.6) + 0.4 * settle * ss(0, 0.15, landed);
    figures.rider(camelBody, riderPose);
    info.riderOnFoot = false;
    return info;
  }

  if (fall >= 1) {
    // He turns to the camel, walks up to it, then turns back to climb on.
    const { meet, walkStart, walkEnd } = plan;
    const turn = Math.cos(Math.PI * (ss(0.4, 0.8, t) - ss(0, 0.4, u)));
    const angle = cruise(t - walkStart, 0, meet, walkEnd - walkStart, 0.4, 0.4);
    const stepping = ss(walkStart, walkStart + 0.4, t) * (1 - ss(walkEnd - 0.4, walkEnd, t));
    riderPose.phase = (-angle * radius) / (MAN_CYCLE * scale);
    riderPose.amp = stepping;
    riderPose.flap += 0.15 * stepping;
    // With his legs apart he is a little lower, so the standing foot stays on the ground.
    const swing = MAN_SWING * stepping * Math.sin(riderPose.phase * 2 * Math.PI);
    const dip = MAN_LEG * (1 - Math.cos(swing));
    info.riderAngle = angle;
    riderMatrix = onEarth(
      angle, SEAT.x, FOOT_Y, (0.6 * Math.sin(clock * 2.1) * (1 - stepping) - dip) * scale,
      (Math.sign(turn) || 1) * Math.max(0.3, Math.abs(turn))
    );
    const climb = cl((u - 1) / 0.85);
    if (climb > 0) {
      const e = ss(0, 1, climb);
      const move = ss(0.15, 1, e);
      const start = ap(riderMatrix, SEAT.x, SEAT.y);
      const saddleBody = mul(
        camelMatrix,
        TR(330, 320 + camelPose.drop, 330, 320, camelPose.pitch, 1)
      );
      const end = ap(saddleBody, SEAT.x, SEAT.y);
      const crouch = ss(0, 0.18, e) * (1 - ss(0.18, 0.35, e));
      const hop = Math.sin(Math.PI * move);
      riderMatrix = TR(
        lerp(start[0], end[0], move),
        lerp(start[1], end[1], move) + (8 * crouch - 62 * hop * (1 - move * 0.35)) * scale,
        SEAT.x, SEAT.y, 0.2 * hop, scale
      );
      riderPose.lift = Math.sin(Math.PI * cl(move * 1.1));
      riderPose.seat = ss(0.82, 1, move);
      riderPose.tog = ss(0.9, 1, move);
      riderPose.flap = lerp(riderPose.flap, 0.7 * hop, ss(0, 0.3, move));
    }
  }
  figures.rider(riderMatrix, riderPose);
  return info;
}
