import { Mesh, Points, type Material, type Object3D, type WebGLRenderer } from "three";
import { bloom } from "./bloom";
import { Deck } from "./deck";
import { clamp } from "./math";
import { startLoop } from "./loop";
import { createGL, createPostPasses, pass, raw, Tracker } from "./passes";
import { createRenderer, destroyRenderer, rendererStats, Resolution } from "./renderer";
import { createStage, fitFov, project } from "./stage";
import { barFills, deckControls, deckStore, type LinkBox } from "./store";
import { buildTargets, disposeTargets, type Targets } from "./targets";
import { Layer, loadFonts, resolveFonts } from "./text";
import { createTransitions, type TransitionName } from "./transitions";
import type { Scene, SceneContext, SceneFactory } from "./types";

export interface SceneEntry {
  create: SceneFactory;
  /** Transition used to enter this scene; null for the first. */
  enter: TransitionName | null;
  /** Label for the chapter bar and notes footer. */
  label: string;
}

export interface Engine {
  dispose(): void;
}

export interface DeckDebug {
  manual: boolean;
  go(i: number, beat?: number, bt?: number, t?: number): void;
  trans(i: number, p: number): void;
  step(dt: number): void;
  readonly state: { cur: number; trans: boolean; beat: number; bt: number; t: number };
  readonly stats: { renderersCreated: number; renderersAlive: number };
  /** Scene keys and beats, so tools can visit every beat. */
  readonly scenes: readonly { key: string; beats: readonly { dur: number; hold: number }[] }[];
}

declare global {
  interface Window {
    __deck?: DeckDebug;
  }
}

function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    if (o instanceof Mesh || o instanceof Points) {
      o.geometry.dispose();
      const m = o.material as Material | Material[];
      (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    }
  });
}

function debugEnabled(): boolean {
  return process.env.NODE_ENV === "development" || new URLSearchParams(location.search).get("debug") === "1";
}

export function createEngine(canvas: HTMLCanvasElement, entries: readonly SceneEntry[]): Engine | null {
  const maybeR = createRenderer(canvas);
  if (!maybeR) {
    deckStore.set({ status: "failed" });
    return null;
  }
  const R: WebGLRenderer = maybeR;

  const stage = createStage();
  const resolution = new Resolution();
  const engineTracker = new Tracker();
  const gl = createGL(R, engineTracker);
  const passes = createPostPasses(gl, engineTracker);
  const transitions = createTransitions(gl, engineTracker);
  const layers = [new Layer(), new Layer()];
  let targets: Targets | null = null;

  const resize = () => {
    resolution.apply(R, stage);
    targets = buildTargets(targets, stage.W, stage.H);
  };
  resize();

  const makeContext = (): SceneContext => {
    const tracker = new Tracker();
    return {
      R,
      stage,
      pass: (frag, uniforms, opts) => pass(gl, tracker, frag, uniforms, opts),
      raw: (vs, fs, uniforms, opts) => raw(tracker, vs, fs, uniforms, opts),
      track: (d) => tracker.track(d),
      fitFov: (f) => fitFov(stage, f),
      project: (cam, world) => project(stage, cam, world),
      dispose(root) {
        if (root) disposeTree(root);
        tracker.dispose();
      },
    };
  };
  // fonts resolve before scenes are built, so a scene can preload faces in its factory
  resolveFonts();
  const scenes: Scene[] = entries.map((e) => e.create(makeContext()));

  const refreshUI = () =>
    deckStore.set({ cur: deck.cur, beat: deck.st[deck.cur].beat, playing: deck.playing });
  const deck = new Deck({ beats: scenes.map((s) => s.beats), enterWith: entries.map((e) => e.enter) }, refreshUI);
  deckStore.set({ chapters: entries.map((e, i) => ({ label: e.label, beats: scenes[i].beats.length })) });

  let clock = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let linkKey = "";

  function showLinks(list: readonly { x: number; y: number; w: number; h: number; href: string; label: string }[]) {
    const boxes: LinkBox[] = list.map((l) => ({
      href: l.href,
      label: l.label,
      x: stage.ox + l.x * stage.s,
      y: stage.oy + l.y * stage.s,
      w: l.w * stage.s,
      h: l.h * stage.s,
    }));
    const key = JSON.stringify(boxes);
    if (key !== linkKey) {
      linkKey = key;
      deckStore.set({ links: boxes });
    }
  }

  function frame(dt: number): void {
    if (!targets) return;
    clock += dt;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.5);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.5);
    deck.advance(dt);
    const tr = deck.trans;
    const slots = tr ? [tr.from, tr.to] : [deck.cur];
    const { post, copy } = passes;
    slots.forEach((i, slot) => {
      if (!targets) return;
      const sc = scenes[i],
        S = deck.state(i, dt, mouse);
      sc.update(S);
      const hdr = targets.hdr[slot];
      R.setRenderTarget(hdr);
      R.setClearColor(0x000000, 1);
      R.clear();
      sc.render(hdr);
      bloom(passes, targets, hdr);
      const L = layers[slot],
        g = L.begin(stage);
      sc.text(g, S);
      L.tex.needsUpdate = true;
      post.u.tC.value = hdr.texture;
      post.u.tB.value = targets.bC.texture;
      post.u.tT.value = L.tex;
      post.u.uExp.value = sc.exp;
      post.u.uBloom.value = sc.bloom;
      post.u.uTime.value = clock;
      post.u.uRes.value.set(stage.W, stage.H);
      post.render(targets.ldr[slot]);
    });
    if (tr) {
      transitions[tr.type].draw(targets.ldr[0], targets.ldr[1], clamp(tr.p / tr.dur), clock, stage.W, stage.H);
    } else {
      copy.u.tA.value = targets.ldr[0].texture;
      copy.render(null);
    }
    // chrome
    for (let i = 0; i < scenes.length; i++) {
      const el = barFills[i];
      if (el) el.style.transform = `scaleX(${deck.progress(i)})`;
    }
    const cur = scenes[deck.cur];
    showLinks((!tr && cur.link && cur.link()) || []);
    deckStore.set({ ended: deck.ended, inTransition: !!tr });
  }

  /* ---------- input ---------- */
  const interact = () => {
    if (!deckStore.get().touched) deckStore.set({ touched: true });
  };
  const onClick = () => {
    interact();
    if (deck.ended) return;
    deck.next();
  };
  const onKey = (e: KeyboardEvent) => {
    const t = e.target;
    if (t instanceof Element && t.closest("a,button") && (e.key === "Enter" || e.key === " ")) return;
    if (["ArrowRight", "PageDown", "Enter"].includes(e.key)) {
      interact();
      deck.next();
      e.preventDefault();
    } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
      interact();
      deck.prev();
      e.preventDefault();
    } else if (e.key === " ") {
      interact();
      deck.togglePlay();
      e.preventDefault();
    } else if (e.key === "n" || e.key === "N") {
      deckStore.set({ notesOpen: !deckStore.get().notesOpen });
    } else if (e.key === "r" || e.key === "R" || e.key === "Home") {
      deck.restart();
    } else if (/^[1-9]$/.test(e.key) && +e.key <= scenes.length) {
      interact();
      deck.goTo(+e.key - 1);
    }
  };
  const onMove = (e: PointerEvent) => {
    mouse.tx = (e.clientX / stage.cssW) * 2 - 1;
    mouse.ty = -((e.clientY / stage.cssH) * 2 - 1);
  };
  canvas.addEventListener("click", onClick);
  addEventListener("keydown", onKey);
  addEventListener("pointermove", onMove);
  addEventListener("resize", resize);

  deckControls.current = {
    goTo: (i) => deck.goTo(i),
    restart: () => deck.restart(),
    interact,
  };

  /* ---------- debug hooks ---------- */
  const debug: DeckDebug = {
    manual: false,
    go: (i, beat = 0, bt = 0, t) => deck.go(i, beat, bt, t),
    trans: (i, p) => deck.startTransition(i, p),
    step: (dt) => frame(dt),
    get state() {
      return { cur: deck.cur, trans: !!deck.trans, ...deck.st[deck.cur] };
    },
    scenes: scenes.map((s) => ({ key: s.key, beats: s.beats })),
    get stats() {
      return { renderersCreated: rendererStats.created, renderersAlive: rendererStats.alive };
    },
  };
  if (debugEnabled()) window.__deck = debug;

  /* ---------- start once fonts are in ---------- */
  let disposed = false;
  let stopLoop: (() => void) | null = null;
  let fadeTimer = 0;
  loadFonts().then(() => {
    if (disposed) return;
    refreshUI();
    stopLoop = startLoop((rawDt) => {
      const dt = Math.min(0.05, rawDt);
      if (resolution.track(rawDt, stage)) resize();
      if (!debug.manual) frame(dt);
    });
    frame(0);
    fadeTimer = window.setTimeout(() => deckStore.set({ status: "ready" }), 120);
  });

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      clearTimeout(fadeTimer);
      stopLoop?.();
      canvas.removeEventListener("click", onClick);
      removeEventListener("keydown", onKey);
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", resize);
      if (window.__deck === debug) delete window.__deck;
      deckControls.current = null;
      scenes.forEach((s) => s.dispose());
      layers.forEach((l) => l.dispose());
      disposeTargets(targets);
      targets = null;
      engineTracker.dispose();
      destroyRenderer(R);
      deckStore.reset();
    },
  };
}

/*
 * One engine per canvas, StrictMode-safe. React's dev double mount runs
 * mount -> cleanup -> mount on the same canvas synchronously; cleanup only
 * schedules disposal, and the immediate re-acquire cancels it, so exactly one
 * renderer is ever created. A real unmount lets the timer fire and frees
 * everything.
 */
let live: { canvas: HTMLCanvasElement; engine: Engine | null; timer: number } | null = null;

export function acquireEngine(canvas: HTMLCanvasElement, entries: readonly SceneEntry[]): void {
  if (live && live.canvas === canvas) {
    clearTimeout(live.timer);
    live.timer = 0;
    return;
  }
  if (live) {
    clearTimeout(live.timer);
    live.engine?.dispose();
  }
  live = { canvas, engine: createEngine(canvas, entries), timer: 0 };
}

export function releaseEngine(canvas: HTMLCanvasElement): void {
  if (!live || live.canvas !== canvas) return;
  const l = live;
  l.timer = window.setTimeout(() => {
    l.engine?.dispose();
    if (live === l) live = null;
  }, 0);
}
