/* Small maths, ported unchanged from legacy. */
export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const io3 = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const out3 = (t: number): number => 1 - Math.pow(1 - t, 3);
export const lin = (t: number): number => t;
export const fract = (x: number): number => x - Math.floor(x);
export type Ease = (t: number) => number;

/** Seeded PRNG; identical sequence to legacy, so procedural layouts match. */
export const mulberry = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
