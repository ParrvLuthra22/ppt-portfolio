import type { Object3D, PerspectiveCamera, Vector3, WebGLRenderer, WebGLRenderTarget, IUniform, ShaderMaterialParameters } from "three";
import type { ChapterId } from "@/content";
import type { Ease } from "./math";
import type { Pass, RawMaterial } from "./passes";
import type { Stage } from "./stage";
import type { DemoId } from "./store";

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

/** What a hotspot's card shows. Copy comes from src/content. */
export interface HotspotView {
  title: string;
  body: string;
  /** Illustrative content: the card shows a DEMO label. */
  demo?: boolean;
  /** Optional button on the card. */
  action?: { label: string; run(): void };
}

/** Something the viewer can point at in Explore mode. */
export interface ExploreTarget {
  /** Stable id, unique within the scene. */
  id: string;
  /** Object to raycast against (an invisible proxy sphere for points). */
  hit: Object3D;
  /** For an InstancedMesh: which instance this target is. */
  instanceId?: number;
  /** World position the card is attached to. */
  anchor(out: Vector3): Vector3;
  /** Card content right now (may include live values). */
  info(): HotspotView;
}

/** Orbit limits, in radians and world units, around the scene's pivot. */
export interface OrbitLimits {
  minDist: number;
  maxDist: number;
  /** Polar angle from straight up; keep maxPolar under PI/2 to stay above a floor. */
  minPolar: number;
  maxPolar: number;
  /** Azimuth around the up axis, measured as atan2(x, z) of the camera's offset from the pivot. */
  minAzimuth?: number;
  maxAzimuth?: number;
  /** The camera never goes below this world y. */
  floorY?: number;
}

/** Makes a scene explorable: the viewer gets its camera and can open hotspots. */
export interface ExploreSpec {
  readonly cam: PerspectiveCamera;
  /** Orbit centre for the current shot. */
  pivot(out: Vector3): Vector3;
  limits(): OrbitLimits;
  /** Hotspots that are visible now, in Tab order. */
  targets(): readonly ExploreTarget[];
  /** Hover or keyboard focus: brighten one target through its uniforms (null clears). */
  highlight(id: string | null): void;
  /** Re-sync uniforms derived from the camera after the engine has moved it. */
  syncCamera?(): void;
}

/**
 * A scripted mini-demo on a scene. Its controls are DOM (src/components/Demos);
 * they write to a small state module in src/demos/<id> that the scene reads.
 */
export interface SceneDemo {
  readonly id: DemoId;
  /** Whether the demo is offered now: on its beat, or in Explore mode. */
  shown(beat: number, bt: number, exploring: boolean): boolean;
  /** The dock's anchor point, in stage units; each demo lays itself out around it. */
  dock(): readonly [number, number];
  /**
   * A click on the canvas while the demo is shown (CSS px); true if the demo used it.
   * x is from the window's left, y from the canvas top (they differ when the film is letterboxed).
   */
  click?(x: number, y: number): boolean;
}

/** Where the "Open project" pill sits: top-left at (x, y) in stage units, from `delay` seconds into its beat. */
export interface PillSpec {
  readonly slug: string;
  readonly x: number;
  readonly y: number;
  readonly delay: number;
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
  /** Present when the scene supports Explore mode. */
  readonly explore?: ExploreSpec;
  /**
   * The "Open project" pill. One spec: shown on the last beat only. A list (chapters
   * with more than one project): one entry per beat, null for no pill, and the
   * label names the project. See PillSpec.
   */
  readonly pill?: PillSpec | readonly (PillSpec | null)[];
  readonly demo?: SceneDemo;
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
