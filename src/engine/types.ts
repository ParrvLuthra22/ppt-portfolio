import type { Object3D, PerspectiveCamera, Vector3, WebGLRenderer, WebGLRenderTarget, IUniform, ShaderMaterialParameters } from "three";
import type { ChapterId } from "@/content";
import type { Ease } from "./math";
import type { Pass, RawMaterial } from "./passes";
import type { Stage } from "./stage";

export interface Beat {
  readonly dur: number;
  readonly hold: number;
}

/** What a scene sees each frame. */
export interface SceneState {
  /**
   * Seconds since the scene was entered: the shot clock. Drives anything that
   * frames the shot (entry fades, camera pushes) and is fully scroll-driven.
   */
  t: number;
  /**
   * Ambient time: t plus wall-clock drift while the film is held still in
   * Scroll mode, so water, feeds and particles keep moving. Drives ambient
   * motion only. Equal to t in Play mode from the start, as in legacy.
   */
  at: number;
  dt: number;
  beat: number;
  /** Seconds since the current beat started. */
  bt: number;
  mouse: { readonly x: number; readonly y: number };
  /**
   * 0 before beat b, 1 after it; during beat b, ease((bt - from) / (to - from)).
   * The building block for every animation in the deck.
   */
  k(b: number, from: number, to: number, ease?: Ease): number;
}

/** A clickable region in stage units (1920x1080), drawn by a scene. */
export interface StageLink {
  x: number;
  y: number;
  w: number;
  h: number;
  href: string;
  label: string;
}

export interface Scene {
  readonly key: ChapterId;
  /** Exposure and bloom strength for the post pass. */
  readonly exp: number;
  readonly bloom: number;
  readonly beats: readonly Beat[];
  readonly notes: readonly string[];
  update(S: SceneState): void;
  render(target: WebGLRenderTarget): void;
  text(g: CanvasRenderingContext2D, S: SceneState): void;
  link?(): readonly StageLink[] | null;
  pick?(x: number, y: number): string | null;
  dispose(): void;
}

/** Everything a scene factory needs from the engine. Resources it creates through ctx are freed by ctx.dispose(). */
export interface SceneContext {
  readonly R: WebGLRenderer;
  readonly stage: Stage;
  pass<T extends Record<string, unknown>>(frag: string, uniforms: T, opts?: ShaderMaterialParameters): Pass<T>;
  raw<U extends Record<string, IUniform>>(vs: string, fs: string, uniforms: U, opts?: ShaderMaterialParameters): RawMaterial<U>;
  track<D extends { dispose(): void }>(d: D): D;
  fitFov(f: number): number;
  project(cam: PerspectiveCamera, world: Vector3): [number, number];
  /** Free everything tracked, plus all geometries and materials under root. */
  dispose(root?: Object3D): void;
}

export type SceneFactory = (ctx: SceneContext) => Scene;
