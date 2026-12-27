/** 2D affine matrix [a, b, c, d, e, f] */
export type Matrix = [number, number, number, number, number, number];

export interface CamelPose {
  phase: number;
  amp: number;
  drop: number;
  pitch: number;
  neck: number;
  air: number;
  tail: number;
  ground: number;
  saddle: number;
  stride?: number;
  curve?: number;
}

export interface RiderPose {
  seat: number;
  phase: number;
  amp: number;
  gait: number;
  flap: number;
  flail: number;
  tog: number;
  lift: number;
  ft: number;
  sprawl?: number;
}

export interface CamelFigures {
  G: WebGL2RenderingContext;
  uu: Record<'useT' | 'A' | 'sw' | 'view', WebGLUniformLocation | null>;
  /** Draws the camel and returns the matrix of its (moving) body, which a seated rider must use. */
  camel(m: Matrix, pose: CamelPose): Matrix;
  rider(m: Matrix, pose: RiderPose): void;
  /** Darkens everything drawn so far, 0..1. */
  shade(width: number, height: number, amount: number): void;
  /** Places logo point (x, y) at (px, py) with a rotation and scale. */
  TR(px: number, py: number, x: number, y: number, r: number, sx: number, sy?: number): Matrix;
  ap(m: Matrix, x: number, y: number): [number, number];
  mul(m: Matrix, n: Matrix): Matrix;
  /** Half step length in logo units. */
  ST: number;
  /** Share of a step in which the foot is on the ground. */
  DUTY: number;
  setSweep(v: number): void;
}

export function createFigures(options: { base: string }): Promise<CamelFigures>;
export function cl(x: number, a?: number, b?: number): number;
export function lerp(a: number, b: number, u: number): number;
export function ss(a: number, b: number, t: number): number;
