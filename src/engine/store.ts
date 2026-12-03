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

/** Scroll: the page scroll drives the film. Play: the film autoplays as in legacy, and the scroll follows. */
export type DeckMode = "scroll" | "play";

export interface DeckSnapshot {
  status: "loading" | "ready" | "failed";
  chapters: readonly ChapterInfo[];
  cur: number;
  beat: number;
  mode: DeckMode;
  ended: boolean;
  inTransition: boolean;
  notesOpen: boolean;
  touched: boolean;
  links: readonly LinkBox[];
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
}

export const deckControls: { current: DeckControls | null } = { current: null };

/** Progress-bar fill elements; the engine sets their transform every frame, outside React. */
export const barFills: (HTMLElement | null)[] = [];
