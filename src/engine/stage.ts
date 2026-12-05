import { PerspectiveCamera, Vector3 } from "three";

/**
 * One 1920x1080 virtual stage, centred in the window.
 * cssW/cssH: the canvas in CSS px (the window, or a 16:9 band of it when
 * letterboxed). W/H: drawing buffer in device px. s/ox/oy: stage scale and
 * offset in CSS px, inside the canvas. top: the canvas's offset from the top
 * of the window (non-zero only when letterboxed); add it to place DOM over
 * the canvas, subtract it from pointer coordinates.
 */
export interface Stage {
  cssW: number;
  cssH: number;
  DPR: number;
  W: number;
  H: number;
  s: number;
  ox: number;
  oy: number;
  top: number;
  /** The window, to tell a real resize from a letterboxed canvas. */
  winW: number;
  winH: number;
}

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const createStage = (): Stage => ({ cssW: 1, cssH: 1, DPR: 1, W: 1, H: 1, s: 1, ox: 0, oy: 0, top: 0, winW: 1, winH: 1 });

/** Widen a 16:9 vertical FOV so narrower windows still see the whole subject. */
export function fitFov(st: Stage, f: number): number {
  const a = st.cssW / st.cssH;
  return a >= 16 / 9 ? f : (2 * Math.atan((Math.tan((f * Math.PI) / 360) * (16 / 9)) / a) * 180) / Math.PI;
}

export function toStage(st: Stage, px: number, py: number): [number, number] {
  return [(px - st.ox) / st.s, (py - st.oy) / st.s];
}

const tmp = new Vector3();
/** World point -> stage coordinates (1920x1080 units). */
export function project(st: Stage, cam: PerspectiveCamera, world: Vector3): [number, number] {
  tmp.copy(world).project(cam);
  return toStage(st, ((tmp.x + 1) / 2) * st.cssW, ((1 - tmp.y) / 2) * st.cssH);
}
