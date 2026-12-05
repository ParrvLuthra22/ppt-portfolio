/*
 * Deck UI state for the React chrome. Written by the engine only where
 * something the chrome shows actually changed (never every frame) and read
 * with useSyncExternalStore. No three.js imports: the loader imports this
 * during server rendering.
 */

/** A link region in CSS pixels, positioned over the canvas. */
export interface LinkBox {
  x: number;
  y: number;
  w: number;
  h: number;
  href: string;
  label: string;
}

export interface ChapterInfo {
  label: string;
  beats: number;
}

/** The scripted mini-demos (P08). */
export type DemoId = "vesper" | "vantage" | "upsosh";

/** Scroll: the page scroll drives the film. Play: the film autoplays as in legacy, and the scroll follows. */
export type DeckMode = "scroll" | "play";

/** The open Explore-mode card. */
export interface CardSnapshot {
  id: string;
  title: string;
  body: string;
  demo: boolean;
  action: string | null;
}

/** The "Open project" pill, in CSS pixels. Kept while hidden so it can fade out. */
export interface PillSnapshot {
  slug: string;
  /** The label names the project ("Open Vesper"): set in chapters with more than one. */
  named: boolean;
  x: number;
  y: number;
}

export interface DeckSnapshot {
  /** failed: no WebGL 2 renderer. lite: the Intro ran too slowly; the site falls back to its text version. */
  status: "loading" | "ready" | "failed" | "lite";
  chapters: readonly ChapterInfo[];
  cur: number;
  beat: number;
  mode: DeckMode;
  ended: boolean;
  inTransition: boolean;
  notesOpen: boolean;
  touched: boolean;
  links: readonly LinkBox[];
  /** The current scene can be explored right now. */
  exploreAvailable: boolean;
  exploring: boolean;
  card: CardSnapshot | null;
  /** Title of the hotspot keyboard focus is on, for screen readers. */
  exploreFocus: string;
  pill: PillSnapshot | null;
  pillOn: boolean;
  /** A project panel is open over the film. */
  panelOpen: boolean;
  /** The mini-demo offered right now, if any. */
  demo: DemoId | null;
  /** Focus is inside the demo: the film holds and deck keys pause. */
  demoEngaged: boolean;
}

const initial: DeckSnapshot = {
  status: "loading",
  chapters: [],
  cur: 0,
  beat: 0,
  mode: "scroll",
  ended: false,
  inTransition: false,
  notesOpen: false,
  touched: false,
  links: [],
  exploreAvailable: false,
  exploring: false,
  card: null,
  exploreFocus: "",
  pill: null,
  pillOn: false,
  panelOpen: false,
  demo: null,
  demoEngaged: false,
};

let snap = initial;
const listeners = new Set<() => void>();

export const deckStore = {
  get: (): DeckSnapshot => snap,
  getServer: (): DeckSnapshot => initial,
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(patch: Partial<DeckSnapshot>): void {
    let changed = false;
    for (const k in patch) {
      const key = k as keyof DeckSnapshot;
      if (!Object.is(snap[key], patch[key])) changed = true;
    }
    if (!changed) return;
    snap = { ...snap, ...patch };
    listeners.forEach((l) => l());
  },
  reset(): void {
    snap = initial;
    listeners.forEach((l) => l());
  },
};

/** Commands the chrome can send to the running engine. */
export interface DeckControls {
  goTo(i: number): void;
  restart(): void;
  interact(): void;
  toggleMode(): void;
  toggleExplore(): void;
  cardAction(): void;
  closeCard(): void;
  /** The project panel opened or closed: hold the film while it is up. */
  setPanel(open: boolean): void;
  /** Focus entered or left a mini-demo. */
  setDemo(engaged: boolean): void;
}

/** The mini-demo's anchor: a zero-size element the engine moves to the scene's dock point every frame. */
export const demoDock: { current: HTMLElement | null } = { current: null };

/** The "Open project" pill; key O clicks it. */
export const pillButton: { current: HTMLButtonElement | null } = { current: null };

/** Explore-mode card element; the engine positions it every frame, outside React. */
export const exploreCard: { current: HTMLElement | null } = { current: null };

export const deckControls: { current: DeckControls | null } = { current: null };

/** Progress-bar fill elements; the engine sets their transform every frame, outside React. */
export const barFills: (HTMLElement | null)[] = [];
