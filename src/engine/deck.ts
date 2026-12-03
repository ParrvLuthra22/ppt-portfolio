import { clamp, io3, type Ease } from "./math";
import type { Timeline } from "./timeline";
import { transitionDuration, type TransitionName } from "./transitions";
import type { Beat, SceneState } from "./types";

export interface BeatState {
  beat: number;
  bt: number;
  t: number;
}

export interface ActiveTransition {
  from: number;
  to: number;
  p: number;
  dur: number;
  type: TransitionName;
}

export interface DeckConfig {
  /** Beats of each scene, in deck order. */
  beats: readonly (readonly Beat[])[];
  /** Transition used to enter each scene (index 0 is never entered from a previous one). */
  enterWith: readonly (TransitionName | null)[];
}

/**
 * The deck state machine, ported from legacy with no GL in it.
 * onChange fires wherever legacy called refreshUI().
 */
export class Deck {
  st: BeatState[];
  cur = 0;
  trans: ActiveTransition | null = null;
  playing = true;
  ended = false;

  constructor(
    private readonly cfg: DeckConfig,
    private readonly onChange: () => void,
  ) {
    this.st = cfg.beats.map(() => ({ beat: 0, bt: 0, t: 0 }));
  }

  get count(): number {
    return this.cfg.beats.length;
  }

  private typeFor(i: number): TransitionName {
    return this.cfg.enterWith[i] || "scan";
  }

  reset(i: number): void {
    this.st[i] = { beat: 0, bt: 0, t: 0 };
  }

  next(): void {
    if (this.trans) {
      this.trans.p = this.trans.dur;
      return;
    }
    const beats = this.cfg.beats[this.cur],
      z = this.st[this.cur];
    if (z.beat < beats.length - 1) {
      z.beat++;
      z.bt = 0;
    } else if (this.cur < this.count - 1) {
      this.reset(this.cur + 1);
      const type = this.typeFor(this.cur + 1);
      this.trans = { from: this.cur, to: this.cur + 1, p: 0, dur: transitionDuration(type), type };
    }
    this.onChange();
  }

  prev(): void {
    if (this.trans) {
      this.cur = this.trans.from;
      this.trans = null;
    }
    const z = this.st[this.cur];
    if (z.beat > 0) {
      z.beat--;
      z.bt = this.cfg.beats[this.cur][z.beat].dur;
    } else if (this.cur > 0) {
      this.cur--;
      const beats = this.cfg.beats[this.cur];
      this.st[this.cur].beat = beats.length - 1;
      this.st[this.cur].bt = beats[this.st[this.cur].beat].dur;
    }
    this.ended = false;
    this.onChange();
  }

  goTo(i: number): void {
    if (this.trans) {
      this.cur = this.trans.to;
      this.trans = null;
    }
    this.ended = false;
    if (i === this.cur) {
      this.reset(i);
      this.onChange();
      return;
    }
    this.reset(i);
    const type = this.typeFor(i);
    this.trans = { from: this.cur, to: i, p: 0, dur: transitionDuration(type), type };
    this.onChange();
  }

  restart(): void {
    this.trans = null;
    this.cur = 0;
    this.st.forEach((_, i) => this.reset(i));
    this.ended = false;
    this.playing = true;
    this.onChange();
  }

  /** Advance clocks, autoplay and transitions by dt. Same order of operations as legacy frame(). */
  advance(dt: number): void {
    const adv = (i: number) => {
      this.st[i].t += dt;
      this.st[i].bt += dt;
    };
    if (this.trans) {
      adv(this.trans.from);
      adv(this.trans.to);
      this.trans.p += dt;
      if (this.trans.p >= this.trans.dur) {
        this.cur = this.trans.to;
        this.trans = null;
        this.onChange();
      }
    } else {
      adv(this.cur);
      const z = this.st[this.cur],
        b = this.cfg.beats[this.cur][z.beat];
      if (this.playing && z.bt > b.dur + b.hold) this.next();
      this.ended = this.cur === this.count - 1 && z.beat === this.cfg.beats[this.cur].length - 1 && z.bt > b.dur * 0.8;
    }
  }

  /** Fraction of each chapter played, for the progress bar. */
  progress(i: number): number {
    if (this.trans && i === this.trans.to) return 0;
    if (i < this.cur) return 1;
    if (i > this.cur) return 0;
    const beats = this.cfg.beats[i],
      z = this.st[i],
      b = beats[z.beat];
    const span = b.hold === Infinity ? b.dur : b.dur + b.hold;
    return (z.beat + clamp(z.bt / span)) / beats.length;
  }

  /**
   * Scroll mode: put the whole deck where the film is at time T. Pure: the
   * same T always gives the same state, in either direction.
   */
  setTime(tl: Timeline, T: number): void {
    const p = tl.at(T);
    const before = this.cur,
      beatBefore = this.st[this.cur].beat;
    // as in legacy, cur stays on the outgoing scene until its transition ends
    this.cur = p.trans ? p.trans.from : p.cur;
    this.st[p.cur] = { ...p.st };
    if (p.trans && p.fromSt) {
      this.st[p.trans.from] = { ...p.fromSt };
      this.trans = { ...p.trans };
    } else this.trans = null;
    const beats = this.cfg.beats[this.cur],
      z = this.st[this.cur];
    this.ended = !this.trans && this.cur === this.count - 1 && z.beat === beats.length - 1 && z.bt > beats[z.beat].dur * 0.8;
    if (this.cur !== before || z.beat !== beatBefore) this.onChange();
  }

  /** Where the deck is on the film's clock (the inverse of setTime). */
  time(tl: Timeline): number {
    const z = this.st[this.cur];
    return tl.timeOf(this.cur, z.beat, z.bt, this.trans);
  }

  /** drift: wall-clock seconds added to ambient time only (see SceneState.at). */
  state(i: number, dt: number, mouse: SceneState["mouse"], drift = 0): SceneState {
    const s = this.st[i];
    return {
      t: s.t,
      at: s.t + drift,
      dt,
      beat: s.beat,
      bt: s.bt,
      mouse,
      k(b: number, a: number, c: number, e: Ease = io3) {
        if (s.beat > b) return 1;
        if (s.beat < b) return 0;
        return e(clamp((s.bt - a) / (c - a)));
      },
    };
  }

  /* test hooks (window.__deck) */
  go(i: number, beat = 0, bt = 0, t?: number): void {
    this.trans = null;
    this.cur = i;
    this.st[i] = { beat, bt, t: t ?? bt + beat * 3 };
    this.onChange();
  }

  startTransition(i: number, p: number): void {
    this.cur = i - 1;
    this.reset(i);
    const type = this.typeFor(i),
      dur = transitionDuration(type);
    this.trans = { from: i - 1, to: i, p: p * dur, dur, type };
  }
}
