import { Mesh, Points, type Material, type Object3D, type WebGLRenderer } from "three";
import { bloom } from "./bloom";
import { Deck } from "./deck";
import { ExploreController } from "./explore";
import { clamp } from "./math";
import { ScrollDriver } from "./scroll";
import { startLoop } from "./loop";
import { createGL, createPostPasses, pass, raw, Tracker } from "./passes";
import { createRenderer, destroyRenderer, rendererStats, Resolution } from "./renderer";
import { createStage, fitFov, project } from "./stage";
import { barFills, deckControls, deckStore, demoDock, exploreCard, pillButton, type DeckMode, type LinkBox } from "./store";
import { buildTargets, disposeTargets, type Targets } from "./targets";
import { Layer, loadFonts, resolveFonts } from "./text";
import { Timeline } from "./timeline";
import { CROSSFADE_DUR, createCrossfade, createTransitions, type TransitionName } from "./transitions";
import type { Beat, PillSpec, Scene, SceneContext, SceneFactory } from "./types";

export interface SceneEntry {
  readonly key: string;
  /** Loads the scene's module (a separate chunk, except the Intro's) and returns its factory. */
  load(): Promise<SceneFactory>;
  /** Known before the scene loads: the timeline is built from every chapter's beats. */
  readonly beats: readonly Beat[];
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
  /** Scroll or Play. */
  mode: DeckMode;
  /** Film time: where the deck is on the whole timeline (seconds). */
  readonly T: number;
  /** Scroll mode: jump the page scroll to film time T. */
  seek(T: number): void;
  /** Indices of the scenes built now (the rest are unloaded or not loaded yet). */
  readonly built: readonly number[];
  /** Total film length and every beat's rest point. */
  readonly timeline: { total: number; rests: readonly number[]; firstRest: readonly number[] };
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

const debugParam = (): boolean => new URLSearchParams(location.search).get("debug") === "1";

function debugEnabled(): boolean {
  return process.env.NODE_ENV === "development" || debugParam();
}

export function createEngine(canvas: HTMLCanvasElement, spacer: HTMLElement, entries: readonly SceneEntry[]): Engine | null {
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
  const crossfade = createCrossfade(gl, engineTracker);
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

  /*
   * Scenes are built on demand: the current one, and the next one ahead of
   * time. One more than two chapters from the current one is disposed, and
   * rebuilt if the film comes back to it. Until a scene is ready its frames
   * are black.
   */
  let disposed = false;
  const N = entries.length;
  const scenes: (Scene | null)[] = entries.map(() => null);
  const loading: (Promise<void> | null)[] = entries.map(() => null);
  /** A failed chunk load (offline) is retried after a pause, not every frame. */
  const retryAt: number[] = entries.map(() => 0);
  const ensure = (i: number): Promise<void> => {
    if (i < 0 || i >= N || scenes[i] || disposed) return Promise.resolve();
    if (loading[i]) return loading[i];
    if (performance.now() < retryAt[i]) return Promise.resolve();
    const p = entries[i]
      .load()
      .then((create) => {
        if (!disposed && !scenes[i]) scenes[i] = create(makeContext());
      })
      .catch((err: unknown) => {
        retryAt[i] = performance.now() + 3000;
        console.warn(`scene ${entries[i].key} failed to load`, err);
      })
      .finally(() => {
        loading[i] = null;
      });
    loading[i] = p;
    return p;
  };
  /** Free every scene more than two chapters away from the current one (and not in a transition). */
  const prune = () => {
    const tr = deck.trans;
    for (let i = 0; i < N; i++) {
      const sc = scenes[i];
      if (!sc || Math.abs(i - deck.cur) <= 2 || (tr && (i === tr.from || i === tr.to))) continue;
      sc.dispose();
      scenes[i] = null;
    }
  };

  const keys = entries.map((e) => e.key);
  let hashReady = false;
  /** Keeps #chapter in the URL without adding history entries; the intro has none. */
  const syncHash = () => {
    // /work/<slug> is open over the film: the URL belongs to the panel
    if (!hashReady || location.pathname !== "/") return;
    const want = deck.cur === 0 ? "" : `#${keys[deck.cur]}`;
    if (location.hash !== want) history.replaceState(history.state, "", want || location.pathname + location.search);
  };
  const refreshUI = () => {
    deckStore.set({ cur: deck.cur, beat: deck.st[deck.cur].beat });
    syncHash();
  };
  const cfg = { beats: entries.map((e) => e.beats), enterWith: entries.map((e) => e.enter) };
  const deck = new Deck(cfg, refreshUI);
  const tl = new Timeline(cfg.beats, cfg.enterWith);
  deckStore.set({ chapters: entries.map((e) => ({ label: e.label, beats: e.beats.length })) });

  /* ---------- Scroll / Play ---------- */
  let mode: DeckMode = "scroll";
  /** Wall-clock seconds added to ambient time while the film is held in Scroll mode (SceneState.at). */
  let drift = 0;
  let snappedAt = 0;
  const driver = new ScrollDriver(spacer, tl.total, () => setMode("scroll"));
  const explore = new ExploreController(
    canvas,
    stage,
    {
      card: (v) =>
        deckStore.set({ card: v && { id: v.id, title: v.title, body: v.body, demo: !!v.demo, action: v.action?.label ?? null } }),
      focus: (title) => deckStore.set({ exploreFocus: title }),
      done: () => {
        syncLock();
        deckStore.set({ exploring: false, card: null, exploreFocus: "" });
      },
    },
    () => driver.reducedMotion,
  );

  /** A project panel is open over the film: hold the film and leave the keyboard to the panel. */
  let panelOpen = false;
  /** Scene text opacity under a panel: it fades out over 0.3 s so nothing reads through the glass. */
  let panelTextA = 1;
  function setPanel(open: boolean): void {
    if (open === panelOpen) return;
    panelOpen = open;
    syncLock();
    deckStore.set({ panelOpen: open });
  }
  /** Focus is inside a mini-demo: hold the film, pause scrolling and deck keys (Esc leaves). */
  let demoEngaged = false;
  function setDemo(on: boolean): void {
    if (on === demoEngaged) return;
    demoEngaged = on;
    syncLock();
    deckStore.set({ demoEngaged: on });
    if (on) interact();
  }
  /** The page scroll stays put while anything holds the film. */
  function syncLock(): void {
    if (explore.held || panelOpen || demoEngaged) driver.lock();
    else driver.unlock();
  }

  /** E / the Explore button: hold the film and hand over the camera, or ease back to the shot. */
  function toggleExplore(): void {
    if (explore.active) {
      explore.leave();
      return;
    }
    const spec = scenes[deck.cur]?.explore;
    if (!spec || deck.trans) return;
    driver.lock();
    explore.card = exploreCard.current;
    explore.enter(spec);
    deckStore.set({ exploring: true });
  }
  /** Navigation cuts out of Explore at once. */
  const leaveExplore = () => {
    if (explore.held) explore.leaveNow();
  };

  function setMode(m: DeckMode): void {
    if (m === mode) return;
    leaveExplore();
    if (m === "scroll") {
      // carry on from wherever Play left the deck; keep ambient motion continuous
      const T = deck.time(tl),
        before = deck.st[deck.cur].t;
      deck.setTime(tl, T);
      drift += before - deck.st[deck.cur].t;
      driver.following = false;
      driver.jump(T);
      driver.lastUser = performance.now(); // let the snap settle a half-played beat
    } else {
      deck.setTime(tl, driver.T);
      driver.jump(driver.T); // drop any scroll still easing
      driver.following = true;
      deck.playing = true;
    }
    mode = m;
    deckStore.set({ mode });
  }

  /** Ease the scroll to film time T, faster for longer trips. */
  function travel(T: number): void {
    driver.to(T, clamp(0.5 + Math.abs(T - driver.aim) * 0.08, 0.6, 1.6));
  }
  function goChapter(i: number): void {
    leaveExplore();
    if (mode === "play") {
      deck.goTo(i);
      return;
    }
    const from = tl.sceneAt(driver.aim);
    if (Math.abs(from - i) > 1) {
      // don't fast-forward through every chapter in between: cut to just before this one's entry
      if (i === 0) {
        driver.jump(0);
        return;
      }
      driver.jump(Math.max(0, tl.spans[i].start - 0.4));
    }
    travel(tl.firstRest(i));
  }
  function stepBeat(dir: 1 | -1): void {
    leaveExplore();
    if (mode === "play") {
      if (dir > 0) deck.next();
      else deck.prev();
      return;
    }
    travel(dir > 0 ? tl.nextRest(driver.aim) : tl.prevRest(driver.aim));
  }
  function restart(): void {
    leaveExplore();
    if (mode === "play") deck.restart();
    else {
      driver.jump(0);
      deck.setTime(tl, 0);
    }
  }
  /** 600 ms after the user stops scrolling, ease to the nearest beat's rest point. */
  function maybeSnap(now: number): void {
    if (driver.touching || driver.animating || driver.lastUser <= snappedAt || now - driver.lastActivity < 600) return;
    snappedAt = now;
    const T = driver.T,
      r = tl.nearestRest(T);
    if (Math.abs(r - T) > 0.1) travel(r);
  }

  let clock = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let linkKey = "";

  function showLinks(list: readonly { x: number; y: number; w: number; h: number; href: string; label: string }[]) {
    const boxes: LinkBox[] = list.map((l) => ({
      href: l.href,
      label: l.label,
      x: stage.ox + l.x * stage.s,
      y: stage.top + stage.oy + l.y * stage.s,
      w: l.w * stage.s,
      h: l.h * stage.s,
    }));
    const key = JSON.stringify(boxes);
    if (key !== linkKey) {
      linkKey = key;
      deckStore.set({ links: boxes });
    }
  }

  let pillKey = "",
    pillOnAt = -1;
  const isPillList = (s: Scene["pill"]): s is readonly (PillSpec | null)[] => Array.isArray(s);
  /**
   * The "Open project" pill: once the beat's text is in, on the scene's last beat, or on
   * each beat that names a project when the chapter has several (its target follows the beat).
   * It stays up (under the backdrop) while its panel is open, so focus can return to it.
   */
  function showPill(sc: Scene | null, inTransition: boolean): void {
    const st = deck.st[deck.cur];
    const spec = sc?.pill;
    const named = isPillList(spec);
    const p: PillSpec | null = !spec ? null : isPillList(spec) ? (spec[st.beat] ?? null) : st.beat === entries[deck.cur].beats.length - 1 ? spec : null;
    const on = !!p && !inTransition && !explore.held && !demoEngaged && st.bt >= p.delay;
    const now = performance.now();
    if (on) pillOnAt = now;
    // a new target waits for the old pill to finish fading out (0.5 s), so its label never swaps mid-fade
    if (p && (on || now - pillOnAt > 600)) {
      const box = { slug: p.slug, named, x: Math.round(stage.ox + p.x * stage.s), y: Math.round(stage.top + stage.oy + p.y * stage.s) };
      const key = `${box.slug} ${box.x} ${box.y}`;
      if (key !== pillKey) {
        pillKey = key;
        deckStore.set({ pill: box });
      }
    }
    deckStore.set({ pillOn: on });
  }

  /** The scene's mini-demo: offered on its beat or in Explore mode; its dock follows the scene. */
  function showDemo(sc: Scene | null, inTransition: boolean): void {
    const st = deck.st[deck.cur],
      dm = sc?.demo;
    const shown = dm && !inTransition && !panelOpen && dm.shown(st.beat, st.bt, explore.held) ? dm.id : null;
    deckStore.set({ demo: shown });
    if (!shown) {
      if (demoEngaged) setDemo(false);
      return;
    }
    const el = demoDock.current;
    if (el && dm) {
      const [x, y] = dm.dock();
      el.style.transform = `translate3d(${Math.round(stage.ox + x * stage.s)}px, ${Math.round(stage.top + stage.oy + y * stage.s)}px, 0)`;
      // the stage mapping, for anything a demo pins to the window in stage units
      const root = el.parentElement;
      if (root) {
        root.style.setProperty("--s", stage.s.toFixed(4));
        root.style.setProperty("--ox", `${Math.round(stage.ox)}px`);
        root.style.setProperty("--oy", `${Math.round(stage.top + stage.oy)}px`);
      }
    }
  }
  /** D: put the keyboard in the demo. */
  function focusDemo(): boolean {
    const dock = demoDock.current;
    // a text field if there is one, else the first button
    const first = dock?.querySelector<HTMLElement>("input:not([disabled])") ?? dock?.querySelector<HTMLElement>("button:not([disabled])");
    first?.focus();
    return !!first;
  }

  /**
   * live: driven by the animation loop (scroll or autoplay). The debug step()
   * hook passes false and always advances like legacy, for repeatable frames.
   */
  function frame(dt: number, live = false): void {
    if (!targets) return;
    clock += dt;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.5);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.5);
    const frozen = debug.manual || debugParam();
    panelTextA = clamp(panelTextA + (panelOpen ? -dt : dt) / 0.3);
    const textA = Math.min(explore.textA, panelTextA);
    if (explore.held || panelOpen || demoEngaged) {
      // Explore, project panels and demos in use hold the film where it is; ambient motion keeps
      // running, unless the reader asked for less motion
      if (!frozen && !driver.reducedMotion) drift += dt;
    } else if (live && mode === "scroll") {
      deck.setTime(tl, driver.T);
      if (!frozen) drift += dt;
      const now = performance.now();
      maybeSnap(now);
      if (driver.lastUser > 0) interact();
    } else {
      deck.advance(dt);
      if (live) driver.follow(deck.time(tl));
    }
    const tr = deck.trans;
    const slots = tr ? [tr.from, tr.to] : [deck.cur];
    // build what is on screen, and the next chapter ahead of time; free what is far away
    slots.forEach((i) => void ensure(i));
    void ensure(deck.cur + 1);
    prune();
    const { post, copy } = passes;
    slots.forEach((i, slot) => {
      if (!targets) return;
      const sc = scenes[i],
        S = deck.state(i, dt, mouse, drift);
      if (!sc) {
        // not loaded yet: a black frame
        R.setRenderTarget(targets.ldr[slot]);
        R.setClearColor(0x000000, 1);
        R.clear();
        return;
      }
      const exploring = !tr && i === deck.cur && explore.held;
      if (exploring) explore.beforeUpdate();
      sc.update(S);
      if (exploring) explore.afterUpdate(dt);
      const hdr = targets.hdr[slot];
      R.setRenderTarget(hdr);
      R.setClearColor(0x000000, 1);
      R.clear();
      sc.render(hdr);
      bloom(passes, targets, hdr);
      const L = layers[slot],
        g = L.begin(stage);
      sc.text(g, S);
      if (i === deck.cur && textA < 1) {
        // fade the scene's text out while exploring or under a panel (scrims included)
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = "destination-in";
        g.fillStyle = `rgba(0,0,0,${textA})`;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
        g.restore();
      }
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
    if (tr && driver.reducedMotion) {
      // reduced motion: every transition is a short crossfade at its start; the timeline is unchanged
      crossfade.draw(targets.ldr[0], targets.ldr[1], clamp(tr.p / CROSSFADE_DUR), clock, stage.W, stage.H);
    } else if (tr) {
      transitions[tr.type].draw(targets.ldr[0], targets.ldr[1], clamp(tr.p / tr.dur), clock, stage.W, stage.H);
    } else {
      copy.u.tA.value = targets.ldr[0].texture;
      copy.render(null);
    }
    // chrome
    for (let i = 0; i < N; i++) {
      const el = barFills[i];
      if (el) el.style.transform = `scaleX(${deck.progress(i)})`;
    }
    const cur = scenes[deck.cur];
    showLinks((!tr && !explore.held && cur?.link?.()) || []);
    showPill(cur, !!tr);
    showDemo(cur, !!tr);
    deckStore.set({ ended: deck.ended, inTransition: !!tr, exploreAvailable: !tr && !!cur?.explore });
  }

  /* ---------- input ---------- */
  const interact = () => {
    if (!deckStore.get().touched) deckStore.set({ touched: true });
  };
  const toggleMode = () => setMode(mode === "scroll" ? "play" : "scroll");
  /** Was a demo in use when this click began? (Focus has left it by the time the click lands.) */
  let demoAtDown = false;
  const onDown = () => {
    demoAtDown = demoEngaged;
  };
  const onClick = (e: MouseEvent) => {
    if (explore.held) return; // Explore handles its own pointer input
    interact();
    if (deckStore.get().demo) {
      // a mini-demo can claim clicks on the canvas (a Vantage span)
      if (scenes[deck.cur]?.demo?.click?.(e.clientX, e.clientY - stage.top)) {
        focusDemo();
        return;
      }
      // a click beside a demo in use just leaves it, rather than moving the film on
      // (touch can engage a demo without focusing anything, so no blur would say so)
      if (demoAtDown) {
        setDemo(false);
        return;
      }
    }
    if (deck.ended) return;
    stepBeat(1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (panelOpen || demoEngaged) return; // the panel or the demo owns the keyboard
    const t = e.target;
    if (t instanceof Element && t.closest("a,button") && (e.key === "Enter" || e.key === " ")) return;
    if ((e.key === "d" || e.key === "D") && deckStore.get().demo && focusDemo()) {
      interact();
      e.preventDefault();
      return;
    }
    if (explore.active) {
      // Explore owns the keyboard: Tab cycles hotspots, Enter opens one, E or Esc go back to the film
      if (e.key === "Tab") explore.cycle(e.shiftKey ? -1 : 1);
      else if (e.key === "Enter") explore.activate();
      else if (e.key === "Escape" || e.key === "e" || e.key === "E") toggleExplore();
      else if (e.key === "n" || e.key === "N") deckStore.set({ notesOpen: !deckStore.get().notesOpen });
      else if (![" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      return;
    }
    if (e.key === "e" || e.key === "E") {
      interact();
      toggleExplore();
      e.preventDefault();
    } else if ((e.key === "o" || e.key === "O") && deckStore.get().pillOn) {
      pillButton.current?.click();
      e.preventDefault();
    } else if (["ArrowRight", "ArrowDown", "PageDown", "Enter"].includes(e.key)) {
      interact();
      stepBeat(1);
      e.preventDefault();
    } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
      interact();
      stepBeat(-1);
      e.preventDefault();
    } else if (e.key === " ") {
      interact();
      toggleMode();
      e.preventDefault();
    } else if (e.key === "n" || e.key === "N") {
      deckStore.set({ notesOpen: !deckStore.get().notesOpen });
    } else if (e.key === "r" || e.key === "R" || e.key === "Home") {
      restart();
      e.preventDefault();
    } else if (/^[1-9]$/.test(e.key) && +e.key <= N) {
      interact();
      goChapter(+e.key - 1);
    }
  };
  const onHash = () => {
    if (panelOpen) return;
    const i = Math.max(0, keys.indexOf(decodeURIComponent(location.hash.slice(1)) as (typeof keys)[number]));
    // closing a panel goes back from /work/<slug> to /#<chapter>: already there, stay on the beat
    if (i === deck.cur) return;
    goChapter(i);
  };
  /* The mobile address bar resizes the viewport as it slides; rebuild targets once it settles. */
  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (innerWidth !== stage.winW || innerHeight !== stage.winH) resize();
    }, 150);
  };
  const onMove = (e: PointerEvent) => {
    // the camera's mouse parallax is decoration: none with reduced motion
    if (driver.reducedMotion) {
      mouse.tx = mouse.ty = 0;
      return;
    }
    mouse.tx = (e.clientX / stage.cssW) * 2 - 1;
    mouse.ty = -(((e.clientY - stage.top) / stage.cssH) * 2 - 1);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("click", onClick);
  addEventListener("keydown", onKey);
  addEventListener("pointermove", onMove);
  addEventListener("resize", onResize);
  addEventListener("hashchange", onHash);

  deckControls.current = {
    goTo: goChapter,
    restart,
    interact,
    toggleMode,
    toggleExplore,
    cardAction: () => explore.runAction(),
    closeCard: () => explore.closeCard(),
    setPanel,
    setDemo,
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
    scenes: entries.map((e) => ({ key: e.key, beats: e.beats })),
    get stats() {
      return { renderersCreated: rendererStats.created, renderersAlive: rendererStats.alive };
    },
    get mode() {
      return mode;
    },
    set mode(m) {
      setMode(m);
    },
    get T() {
      return deck.time(tl);
    },
    seek: (T) => driver.jump(T),
    get built() {
      return scenes.flatMap((s, i) => (s ? [i] : []));
    },
    timeline: { total: tl.total, rests: tl.rests, firstRest: entries.map((_, i) => tl.firstRest(i)) },
  };
  if (debugEnabled()) window.__deck = debug;

  /*
   * Speed check: if the Intro runs below 20 fps for 2 s (after a second to
   * settle), the device can't carry the film and the site falls back to its
   * text version. Counted in half-second windows; stalls (a hidden tab, a GC
   * pause over half a second) reset it. ?film=1 turns the check off.
   */
  const speed = { on: new URLSearchParams(location.search).get("film") !== "1", readyAt: 0, time: 0, frames: 0, slow: 0 };
  function checkSpeed(raw: number): void {
    if (!speed.on) return;
    const now = performance.now();
    if (deckStore.get().status !== "ready" || deck.cur !== 0 || explore.held || raw > 0.5) {
      speed.readyAt = speed.time = speed.frames = speed.slow = 0;
      return;
    }
    if (!speed.readyAt) speed.readyAt = now;
    if (now - speed.readyAt < 1000) return;
    speed.time += raw;
    speed.frames++;
    if (speed.time < 0.5) return;
    speed.slow = speed.frames / speed.time < 20 ? speed.slow + speed.time : 0;
    speed.time = speed.frames = 0;
    if (speed.slow >= 2) {
      speed.on = false;
      deckStore.set({ status: "lite" });
    }
  }

  /* ---------- start once fonts are in ---------- */
  let stopLoop: (() => void) | null = null;
  let fadeTimer = 0;
  // opening /#vantage starts at Vantage: that scene (not the Intro) is the one to wait for
  const start = keys.indexOf(decodeURIComponent(location.hash.slice(1)));
  Promise.all([loadFonts(), ensure(Math.max(start, 0))]).then(() => {
    if (disposed) return;
    const T0 = start > 0 ? tl.firstRest(start) : 0;
    driver.jump(T0);
    deck.setTime(tl, T0);
    hashReady = true;
    refreshUI();
    stopLoop = startLoop((rawDt) => {
      const dt = Math.min(0.05, rawDt);
      if (resolution.track(rawDt, stage)) resize();
      checkSpeed(rawDt);
      if (debug.manual) return;
      driver.tick(performance.now());
      frame(dt, true);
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
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("click", onClick);
      removeEventListener("keydown", onKey);
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", onResize);
      removeEventListener("hashchange", onHash);
      clearTimeout(resizeTimer);
      explore.dispose();
      driver.dispose();
      if (window.__deck === debug) delete window.__deck;
      deckControls.current = null;
      scenes.forEach((s) => s?.dispose());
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

export function acquireEngine(canvas: HTMLCanvasElement, spacer: HTMLElement, entries: readonly SceneEntry[]): void {
  if (live && live.canvas === canvas) {
    clearTimeout(live.timer);
    live.timer = 0;
    return;
  }
  if (live) {
    clearTimeout(live.timer);
    live.engine?.dispose();
  }
  live = { canvas, engine: createEngine(canvas, spacer, entries), timer: 0 };
}

export function releaseEngine(canvas: HTMLCanvasElement): void {
  if (!live || live.canvas !== canvas) return;
  const l = live;
  l.timer = window.setTimeout(() => {
    l.engine?.dispose();
    if (live === l) live = null;
  }, 0);
}
