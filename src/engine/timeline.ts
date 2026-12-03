import { transitionDuration, type TransitionName } from "./transitions";
import type { Beat } from "./types";

/**
 * The whole film on one clock, T seconds from the first frame of the intro,
 * laid out exactly as legacy autoplay plays it:
 *
 * - each beat lasts dur + hold;
 * - when a scene's last hold ends, the next scene's entry transition starts
 *   and that scene's own clock starts at 0 (its beat 0 plays under the
 *   transition, while the outgoing scene keeps running past its hold);
 * - the last scene's hold is infinite in legacy; here it gets a finite tail.
 *
 * Everything here is a pure function of T, so the deck can be scrubbed in
 * both directions.
 */

/** How long the last beat of the film stays on screen after it has played in. */
export const TAIL = 3;

export interface SceneSpan {
  /** Global time the scene's clock starts (its entry transition starts here). */
  start: number;
  /** Length of the scene on its own clock, until the next scene takes over. */
  len: number;
  /** Entry transition, or null for the first scene. */
  enter: { type: TransitionName; dur: number } | null;
  /** Start of each beat on the scene's own clock. */
  beatStart: number[];
}

export interface TimelinePoint {
  cur: number;
  /** Mid-transition: from is still running past its hold, to is at its own time `p`. */
  trans: { from: number; to: number; p: number; dur: number; type: TransitionName } | null;
  /** Beat state of `cur` (the incoming scene during a transition). */
  st: { beat: number; bt: number; t: number };
  /** Beat state of the outgoing scene during a transition. */
  fromSt: { beat: number; bt: number; t: number } | null;
}

export class Timeline {
  readonly spans: SceneSpan[];
  readonly total: number;
  /** Rest points in film order: T = 0, then one per beat where its text has settled. */
  readonly rests: number[];
  /** Index into rests of each scene's first beat. */
  private readonly firstRestIndex: number[] = [];

  constructor(
    private readonly beats: readonly (readonly Beat[])[],
    enterWith: readonly (TransitionName | null)[],
  ) {
    let at = 0;
    this.spans = beats.map((bs, i) => {
      const beatStart: number[] = [];
      let len = 0;
      bs.forEach((b, j) => {
        beatStart.push(len);
        const last = i === beats.length - 1 && j === bs.length - 1;
        len += last ? b.dur + TAIL : b.dur + b.hold;
      });
      const type = enterWith[i] ?? "scan";
      const span: SceneSpan = {
        start: at,
        len,
        enter: i === 0 ? null : { type, dur: transitionDuration(type) },
        beatStart,
      };
      at += len;
      return span;
    });
    this.total = at;
    // the opening frame is a resting place too, as is the very end
    this.rests = [0];
    this.spans.forEach((s, i) => {
      this.firstRestIndex.push(this.rests.length);
      beats[i].forEach((b, j) => {
        const last = i === beats.length - 1 && j === beats[i].length - 1;
        // the final beat rests at the very end, so the bottom of the page is a resting place
        const rest = s.beatStart[j] + b.dur + (last ? TAIL : 0.5 * Math.min(b.hold, 3));
        // a beat at rest is never still under its scene's entry transition
        this.rests.push(s.start + Math.max(rest, (s.enter?.dur ?? 0) + 0.2));
      });
    });
  }

  clamp(T: number): number {
    return Math.min(Math.max(T, 0), this.total);
  }

  /** Scene whose clock is running at T (the incoming one during a transition). */
  sceneAt(T: number): number {
    T = this.clamp(T);
    for (let i = this.spans.length - 1; i > 0; i--) if (T >= this.spans[i].start) return i;
    return 0;
  }

  /** Beat state of scene i at its own time tau (may run past its last hold). */
  local(i: number, tau: number): { beat: number; bt: number; t: number } {
    const s = this.spans[i];
    let beat = 0;
    for (let j = s.beatStart.length - 1; j > 0; j--)
      if (tau >= s.beatStart[j]) {
        beat = j;
        break;
      }
    return { beat, bt: tau - s.beatStart[beat], t: tau };
  }

  at(T: number): TimelinePoint {
    T = this.clamp(T);
    const cur = this.sceneAt(T);
    const s = this.spans[cur];
    const tau = T - s.start;
    const st = this.local(cur, tau);
    if (s.enter && tau < s.enter.dur) {
      const from = cur - 1;
      return {
        cur,
        trans: { from, to: cur, p: tau, dur: s.enter.dur, type: s.enter.type },
        st,
        fromSt: this.local(from, T - this.spans[from].start),
      };
    }
    return { cur, trans: null, st, fromSt: null };
  }

  /** Global time of a deck position, the inverse of at() (used to make scroll follow Play mode). */
  timeOf(cur: number, beat: number, bt: number, trans: { to: number; p: number } | null): number {
    if (trans) return this.clamp(this.spans[trans.to].start + trans.p);
    const s = this.spans[cur];
    return this.clamp(s.start + s.beatStart[beat] + bt);
  }

  /** Where chapter i has finished entering. */
  chapterStart(i: number): number {
    const s = this.spans[i];
    return s.start + (s.enter?.dur ?? 0);
  }

  /** Where chapter i's first beat has played in and settled: the landing point for jumps. */
  firstRest(i: number): number {
    return i === 0 ? 0 : this.rests[this.firstRestIndex[i]];
  }

  nearestRest(T: number): number {
    let best = this.rests[0];
    for (const r of this.rests) if (Math.abs(r - T) < Math.abs(best - T)) best = r;
    return best;
  }

  nextRest(T: number, eps = 0.05): number {
    return this.rests.find((r) => r > T + eps) ?? this.rests[this.rests.length - 1];
  }

  prevRest(T: number, eps = 0.05): number {
    for (let k = this.rests.length - 1; k >= 0; k--) if (this.rests[k] < T - eps) return this.rests[k];
    return 0;
  }
}
