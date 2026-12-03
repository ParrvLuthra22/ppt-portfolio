import { PerspectiveCamera, Vector3 } from "three";

/**
 * One 1920x1080 virtual stage, centred in the window.
 * cssW/cssH: window in CSS px. W/H: drawing buffer in device px.
 * s/ox/oy: stage scale and offset in CSS px.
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
}

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const createStage = (): Stage => ({ cssW: 1, cssH: 1, DPR: 1, W: 1, H: 1, s: 1, ox: 0, oy: 0 });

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
