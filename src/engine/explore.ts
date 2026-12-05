import { Raycaster, Vector2, Vector3, type Object3D } from "three";
import { clamp, io3 } from "./math";
import type { Stage } from "./stage";
import type { ExploreSpec, ExploreTarget, HotspotView, OrbitLimits } from "./types";

/** Seconds to hand the camera over, and to ease it back to the scripted shot. */
const ENTER = 0.6,
  LEAVE = 0.8,
  TEXT_FADE = 0.3;

export interface ExploreEvents {
  /** The open card changed (null: closed). */
  card(view: (HotspotView & { id: string }) | null): void;
  /** Keyboard focus moved to a hotspot: announce its title. */
  focus(title: string): void;
  /** Explore finished easing back to the film. */
  done(): void;
}

/**
 * Explore mode for the current scene: hands the viewer the scene's camera
 * (orbit with damping, zoom, per-scene limits), raycasts hotspots and keeps
 * the open card next to its object. The deck holds the timeline while
 * `held` is true.
 */
export class ExploreController {
  /** The viewer asked for Explore (false while easing back). */
  active = false;
  /** 0 = scripted shot, 1 = viewer's camera. */
  private u = 0;
  /** Opacity of the scene's text layer. */
  textA = 1;
  private spec: ExploreSpec | null = null;
  private readonly pivot = new Vector3();
  private theta = 0;
  private phi = 0;
  private r = 1;
  private rGoal = 1;
  private vTheta = 0;
  private vPhi = 0;
  /* pointer */
  private readonly ndc = new Vector2(2, 2);
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private dragged = false;
  private downAt = { x: 0, y: 0 };
  private pinch = 0;
  private lastMove = 0;
  /* hotspots */
  private hoverId: string | null = null;
  private focusIdx = -1;
  private selected: ExploreTarget | null = null;
  private cardKey = "";
  private readonly ray = new Raycaster();
  private readonly tmp = new Vector3();
  private readonly look = new Vector3();
  private readonly scripted = new Vector3();
  private readonly dir = new Vector3();
  private readonly orbit = new Vector3();
  /** The card's DOM element, positioned every frame outside React. */
  card: HTMLElement | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly stage: Stage,
    private readonly events: ExploreEvents,
    private readonly reducedMotion: () => boolean,
  ) {}

  /** True while the deck must hold the timeline: exploring or easing back. */
  get held(): boolean {
    return this.active || this.u > 0;
  }

  enter(spec: ExploreSpec): void {
    if (this.active) return;
    if (this.spec !== spec) this.u = 0;
    this.spec = spec;
    this.active = true;
    spec.pivot(this.pivot);
    // start the orbit where the scripted camera is
    this.tmp.copy(spec.cam.position).sub(this.pivot);
    this.r = this.rGoal = Math.max(0.01, this.tmp.length());
    this.phi = Math.acos(clamp(this.tmp.y / this.r, -1, 1));
    this.theta = Math.atan2(this.tmp.x, this.tmp.z);
    this.vTheta = this.vPhi = 0;
    this.clampOrbit(spec.limits());
    this.canvas.style.touchAction = "none";
    addEventListener("wheel", this.onWheel, { passive: false });
    this.canvas.addEventListener("pointerdown", this.onDown);
    addEventListener("pointermove", this.onMove);
    addEventListener("pointerup", this.onUp);
    addEventListener("pointercancel", this.onUp);
  }

  leave(): void {
    if (!this.active) return;
    this.active = false;
    this.select(null);
    this.focusIdx = -1;
    this.hoverId = null;
    this.pointers.clear();
    this.canvas.style.touchAction = "";
    this.canvas.style.cursor = "";
    removeEventListener("wheel", this.onWheel);
    this.canvas.removeEventListener("pointerdown", this.onDown);
    removeEventListener("pointermove", this.onMove);
    removeEventListener("pointerup", this.onUp);
    removeEventListener("pointercancel", this.onUp);
  }

  /** Leave with no easing (the deck is about to cut elsewhere). */
  leaveNow(): void {
    this.leave();
    this.u = 0;
    this.textA = 1;
    this.finish();
  }

  private finish(): void {
    this.spec?.highlight(null);
    this.spec = null;
    this.events.done();
  }

  /* ---------------------------------------------------------- per frame */

  /** Before the scene's update: tell it what to highlight. */
  beforeUpdate(): void {
    if (!this.spec) return;
    const focus = this.focusIdx >= 0 ? this.spec.targets()[this.focusIdx]?.id : null;
    this.spec.highlight(this.active ? (this.hoverId ?? focus ?? this.selected?.id ?? null) : null);
  }

  /** After the scene's update: blend its scripted camera with the viewer's orbit. */
  afterUpdate(dt: number): void {
    const reduced = this.reducedMotion();
    const goal = this.active ? 1 : 0;
    const rate = reduced ? Infinity : this.active ? 1 / ENTER : 1 / LEAVE;
    this.u = goal > this.u ? Math.min(1, this.u + dt * rate) : Math.max(0, this.u - dt * rate);
    const tRate = reduced ? Infinity : 1 / TEXT_FADE;
    this.textA = this.active ? Math.max(0, this.textA - dt * tRate) : Math.min(1, this.textA + dt * tRate);
    const spec = this.spec;
    if (!spec) return;
    if (!this.active && this.u === 0) {
      this.finish();
      return;
    }
    // damped orbit
    if (this.pointers.size === 0) {
      this.theta += this.vTheta * dt;
      this.phi += this.vPhi * dt;
      const damp = Math.exp(-dt * 5);
      this.vTheta *= damp;
      this.vPhi *= damp;
    }
    this.r += (this.rGoal - this.r) * Math.min(1, dt * 8);
    const lim = spec.limits();
    this.clampOrbit(lim);
    // scripted pose, as the scene just set it
    const cam = spec.cam;
    this.scripted.copy(cam.position);
    cam.getWorldDirection(this.dir);
    const sLook = this.tmp.copy(this.scripted).addScaledVector(this.dir, this.scripted.distanceTo(this.pivot));
    const e = io3(this.u);
    const sp = Math.sin(this.phi);
    const orbit = this.orbit.set(
      this.pivot.x + this.r * sp * Math.sin(this.theta),
      this.pivot.y + this.r * Math.cos(this.phi),
      this.pivot.z + this.r * sp * Math.cos(this.theta),
    );
    if (lim.floorY !== undefined) orbit.y = Math.max(orbit.y, lim.floorY);
    cam.position.lerpVectors(this.scripted, orbit, e);
    this.look.lerpVectors(sLook, this.pivot, e);
    cam.lookAt(this.look);
    cam.updateMatrixWorld();
    spec.syncCamera?.();
    if (this.active) this.pick(spec);
    this.placeCard(spec);
  }

  private clampOrbit(l: OrbitLimits): void {
    this.rGoal = clamp(this.rGoal, l.minDist, l.maxDist);
    this.r = clamp(this.r, l.minDist, l.maxDist);
    this.phi = clamp(this.phi, l.minPolar, l.maxPolar);
    if (l.minAzimuth !== undefined && l.maxAzimuth !== undefined) {
      const t = Math.atan2(Math.sin(this.theta), Math.cos(this.theta));
      this.theta = clamp(t, l.minAzimuth, l.maxAzimuth);
      if (this.theta === l.minAzimuth || this.theta === l.maxAzimuth) this.vTheta = 0;
    }
  }

  private pick(spec: ExploreSpec): void {
    if (this.pointers.size > 0 || this.ndc.x > 1) {
      this.setHover(null);
      return;
    }
    const targets = spec.targets();
    const objs: Object3D[] = [];
    for (const t of targets) if (!objs.includes(t.hit)) objs.push(t.hit);
    this.ray.setFromCamera(this.ndc, spec.cam);
    let found: ExploreTarget | null = null;
    for (const hit of this.ray.intersectObjects(objs, false)) {
      found = targets.find((t) => t.hit === hit.object && (t.instanceId === undefined || t.instanceId === hit.instanceId)) ?? null;
      if (found) break;
    }
    this.setHover(found?.id ?? null);
  }

  private setHover(id: string | null): void {
    this.hoverId = id;
    this.canvas.style.cursor = id ? "pointer" : this.pointers.size ? "grabbing" : "grab";
  }

  /** Keep the card beside its object; close it if the object has gone. */
  private placeCard(spec: ExploreSpec): void {
    const sel = this.selected;
    if (!sel) return;
    const live = spec.targets().find((t) => t.id === sel.id);
    if (!live || !this.active) {
      this.select(null);
      return;
    }
    this.selected = live;
    this.publish(live);
    const el = this.card;
    if (!el) return;
    const p = live.anchor(this.tmp).project(spec.cam);
    const W = this.stage.cssW,
      H = this.stage.cssH;
    const x = (p.x * 0.5 + 0.5) * W,
      y = this.stage.top + (-p.y * 0.5 + 0.5) * H;
    const behind = p.z > 1;
    const w = el.offsetWidth,
      h = el.offsetHeight,
      gap = 22;
    const left = x + gap + w > W - 16 ? x - gap - w : x + gap;
    el.style.transform = `translate(${Math.round(clamp(left, 16, W - w - 16))}px, ${Math.round(clamp(y - h / 2, 16, this.stage.winH - h - 70))}px)`;
    el.style.visibility = behind ? "hidden" : "visible";
  }

  private publish(t: ExploreTarget): void {
    const v = t.info();
    const key = `${t.id}|${v.title}|${v.body}|${v.demo ? 1 : 0}|${v.action?.label ?? ""}`;
    if (key === this.cardKey) return;
    this.cardKey = key;
    this.events.card({ ...v, id: t.id });
  }

  private select(t: ExploreTarget | null): void {
    this.selected = t;
    if (t) this.publish(t);
    else if (this.cardKey) {
      this.cardKey = "";
      this.events.card(null);
    }
  }

  /** The open card's action button (Book, Open project). */
  runAction(): void {
    this.selected?.info().action?.run();
  }

  closeCard(): void {
    this.select(null);
  }

  /* ----------------------------------------------------------- keyboard */

  /** Tab / Shift+Tab: move focus through the visible hotspots. */
  cycle(dir: 1 | -1): void {
    const ts = this.spec?.targets() ?? [];
    if (!ts.length) return;
    this.focusIdx = this.focusIdx < 0 ? (dir > 0 ? 0 : ts.length - 1) : (this.focusIdx + dir + ts.length) % ts.length;
    this.hoverId = null;
    const t = ts[this.focusIdx];
    this.events.focus(t.info().title);
    if (this.selected) this.select(t);
  }

  /** Enter: open the focused hotspot's card; Enter again runs its action. */
  activate(): void {
    const t = this.spec?.targets()[this.focusIdx];
    if (!t) return;
    if (this.selected?.id === t.id) this.runAction();
    else this.select(t);
  }

  /* ------------------------------------------------------------ pointer */

  private setNdc(x: number, y: number): void {
    this.ndc.set((x / this.stage.cssW) * 2 - 1, -((y - this.stage.top) / this.stage.cssH) * 2 + 1);
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.rGoal *= Math.exp(clamp(dy, -200, 200) * 0.0015);
  };

  private onDown = (e: PointerEvent) => {
    this.canvas.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.dragged = false;
      this.downAt = { x: e.clientX, y: e.clientY };
      this.vTheta = this.vPhi = 0;
    } else this.pinch = this.spread();
    this.lastMove = performance.now();
    this.canvas.style.cursor = "grabbing";
  };

  private spread(): number {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private onMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") this.setNdc(e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) > 5) this.dragged = true;
    if (this.pointers.size >= 2) {
      const s = this.spread();
      if (this.pinch > 0 && s > 0) this.rGoal *= this.pinch / s;
      this.pinch = s;
      this.dragged = true;
      return;
    }
    const now = performance.now(),
      dt = Math.max(0.008, (now - this.lastMove) / 1000);
    this.lastMove = now;
    const k = 4.5 / Math.max(this.stage.cssH, 1);
    this.theta -= dx * k;
    this.phi -= dy * k;
    this.vTheta = (-dx * k) / dt;
    this.vPhi = (-dy * k) / dt;
  };

  private onUp = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.pointers.size === 1) this.pinch = 0;
    if (this.pointers.size > 0) return;
    // a flick keeps turning; a held stop doesn't
    if (performance.now() - this.lastMove > 80) this.vTheta = this.vPhi = 0;
    this.canvas.style.cursor = "grab";
    if (this.dragged || e.target !== this.canvas) return;
    // a tap or click: open what's under it, or close the card
    this.setNdc(e.clientX, e.clientY);
    if (this.spec) this.pick(this.spec);
    const t = this.hoverId ? (this.spec?.targets().find((x) => x.id === this.hoverId) ?? null) : null;
    this.select(t);
    if (e.pointerType !== "mouse") this.ndc.set(2, 2);
  };

  dispose(): void {
    this.leave();
  }
}
