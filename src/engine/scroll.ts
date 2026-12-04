import Lenis from "lenis";
import { io3 } from "./math";

/** Film seconds per pixel of page scroll, as pixels per second. */
export const PX_PER_SECOND = 120;
/**
 * Lenis wheel multiplier. A mouse-wheel notch is ~100 px of deltaY, so one
 * notch moves the film ~0.4 s: a small step, while touch and trackpads keep
 * the plain 120 px/s.
 */
const WHEEL_MULTIPLIER = 0.45;

/**
 * Owns the page scroll: Lenis smooth wheel scrolling (native scroll when the
 * user prefers reduced motion), the spacer that makes the page as long as
 * the film, and user-input detection. Times are in film seconds.
 *
 * Touch is never smoothed (syncTouch off), so iOS and Android keep native
 * momentum, and the document itself scrolls, so the address bar collapses.
 */
export class ScrollDriver {
  private lenis: Lenis | null = null;
  private readonly mq = matchMedia("(prefers-reduced-motion: reduce)");
  /** Target of a programmatic animated scroll in progress, in film seconds. */
  private goal: number | null = null;
  private lastY = -1;
  /** Last time (performance.now) the scroll position or user input changed. */
  lastActivity = 0;
  /** Last time the user (not the deck) moved the scroll. */
  lastUser = 0;
  touching = false;
  /** True while the scroll position is set by Play mode, not the user. */
  following = false;
  private followY = -1;
  /** Scroll position the deck last set itself, to tell its own scroll events from the user's. */
  private setY = -1;

  constructor(
    private readonly spacer: HTMLElement,
    private readonly total: number,
    /** The user scrolled (wheel, swipe, keys or the scrollbar). */
    private readonly onUserScroll: () => void,
  ) {
    history.scrollRestoration = "manual";
    spacer.style.height = `calc(${Math.ceil(total * PX_PER_SECOND)}px + 100vh)`;
    this.setSmooth(!this.mq.matches);
    this.mq.addEventListener("change", this.onMotionPref);
    addEventListener("wheel", this.onWheel, { passive: true });
    addEventListener("touchstart", this.onTouchStart, { passive: true });
    addEventListener("touchmove", this.onTouchMove, { passive: true });
    addEventListener("touchend", this.onTouchEnd, { passive: true });
    addEventListener("touchcancel", this.onTouchEnd, { passive: true });
    addEventListener("scroll", this.onScroll, { passive: true });
  }

  get reducedMotion(): boolean {
    return this.mq.matches;
  }

  private setSmooth(on: boolean): void {
    if (on && !this.lenis) {
      this.lenis = new Lenis({
        autoRaf: false,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: WHEEL_MULTIPLIER,
        anchors: false,
        stopInertiaOnNavigate: true,
      });
    } else if (!on && this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }

  private onMotionPref = () => this.setSmooth(!this.mq.matches);

  private locked = false;
  private lockY = 0;
  /** Blocks touch scrolling of the page, but not of panels that scroll themselves. */
  private blockTouch = (e: TouchEvent) => {
    if (e.target instanceof Element && e.target.closest("[data-lenis-prevent]")) return;
    e.preventDefault();
  };

  /** Explore mode and project panels: the page scroll must not move the film. */
  lock(): void {
    if (this.locked) return;
    this.locked = true;
    this.goal = null;
    this.lockY = scrollY;
    this.lenis?.stop();
    addEventListener("touchmove", this.blockTouch, { passive: false });
  }

  unlock(): void {
    if (!this.locked) return;
    this.locked = false;
    removeEventListener("touchmove", this.blockTouch);
    this.lenis?.start();
  }

  private userInput() {
    if (this.locked) return;
    this.goal = null;
    this.lastActivity = this.lastUser = performance.now();
    if (this.following) this.onUserScroll();
  }
  private onWheel = () => this.userInput();
  private onTouchStart = () => {
    this.touching = true;
    this.lastActivity = performance.now();
  };
  private onTouchMove = () => this.userInput();
  private onTouchEnd = () => {
    this.touching = false;
    this.lastActivity = performance.now();
  };
  /** Catches the scrollbar and native scroll keys, which send no wheel or touch events. */
  private onScroll = () => {
    if (this.locked) {
      // the scrollbar or a native key moved the page: put it back
      if (Math.abs(scrollY - this.lockY) > 1) scrollTo({ top: this.lockY, behavior: "instant" });
      return;
    }
    if (this.goal !== null || Math.abs(scrollY - this.setY) < 3) return;
    if (this.following) {
      if (Math.abs(scrollY - this.followY) > 4) this.userInput();
    } else this.lastUser = performance.now();
  };

  private get y(): number {
    return this.lenis ? this.lenis.animatedScroll : scrollY;
  }

  /** Film time at the current scroll position. */
  get T(): number {
    return Math.min(this.total, Math.max(0, this.y / PX_PER_SECOND));
  }

  /** Where the scroll is heading: the goal of an animated scroll, or where it is. */
  get aim(): number {
    return this.goal ?? this.T;
  }

  get animating(): boolean {
    return this.goal !== null;
  }

  /** Call once per animation frame, before reading T. */
  tick(nowMs: number): void {
    this.lenis?.raf(nowMs);
    const y = this.y;
    if (y !== this.lastY) {
      this.lastY = y;
      this.lastActivity = nowMs;
    }
  }

  /** Jump without animation. */
  jump(T: number): void {
    this.goal = null;
    const y = T * PX_PER_SECOND;
    this.setY = Math.round(y);
    if (this.lenis) this.lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo({ top: y, behavior: "instant" });
    this.lastY = this.y;
  }

  /** Play mode: put the scroll where the playhead is, without it counting as user input. */
  follow(T: number): void {
    const y = Math.round(T * PX_PER_SECOND);
    if (Math.abs(y - this.followY) < 1 && Math.abs(scrollY - y) < 2) return;
    this.followY = y;
    this.jump(T);
  }

  /** Ease to film time T (instant when the user prefers reduced motion). */
  to(T: number, duration: number): void {
    if (!this.lenis) {
      this.jump(T);
      return;
    }
    this.goal = T;
    this.lenis.scrollTo(T * PX_PER_SECOND, {
      duration,
      easing: io3,
      force: true,
      onComplete: () => {
        if (this.goal === T) this.goal = null;
      },
    });
  }

  dispose(): void {
    this.mq.removeEventListener("change", this.onMotionPref);
    removeEventListener("wheel", this.onWheel);
    removeEventListener("touchstart", this.onTouchStart);
    removeEventListener("touchmove", this.onTouchMove);
    removeEventListener("touchend", this.onTouchEnd);
    removeEventListener("touchcancel", this.onTouchEnd);
    removeEventListener("scroll", this.onScroll);
    this.unlock();
    this.setSmooth(false);
    this.spacer.style.height = "";
  }
}
