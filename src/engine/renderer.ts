import { WebGLRenderer } from "three";
import { STAGE_H, STAGE_W, type Stage } from "./stage";

/** Live counters so StrictMode double-mounts can be checked from __deck.stats. */
export const rendererStats = { created: 0, alive: 0 };

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer | null {
  try {
    const R = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    R.autoClear = false;
    rendererStats.created++;
    rendererStats.alive++;
    return R;
  } catch {
    return null;
  }
}

export function destroyRenderer(R: WebGLRenderer): void {
  R.dispose();
  R.forceContextLoss();
  rendererStats.alive--;
}

/**
 * Adaptive resolution: DPR capped at 1.5 (1 above 2.4M CSS pixels); when the
 * frame-time EMA stays above 30 ms for 1.5 s the cap drops to 1.
 */
export class Resolution {
  dprCap = 1.5;
  private ema = 1 / 60;
  private slowFor = 0;

  apply(R: WebGLRenderer, st: Stage): void {
    st.winW = innerWidth;
    st.winH = innerHeight;
    // portrait touch screens: the film plays letterboxed, in a 16:9 band across the middle
    const letterbox = innerHeight > innerWidth && matchMedia("(pointer: coarse)").matches;
    st.cssW = innerWidth;
    st.cssH = letterbox ? Math.round((innerWidth * STAGE_H) / STAGE_W) : innerHeight;
    st.top = letterbox ? Math.round((innerHeight - st.cssH) / 2) : 0;
    const style = R.domElement.style;
    style.top = letterbox ? `${st.top}px` : "";
    style.height = letterbox ? `${st.cssH}px` : "";
    st.DPR = Math.min(devicePixelRatio || 1, st.cssW * st.cssH > 2.4e6 ? 1 : this.dprCap);
    R.setPixelRatio(st.DPR);
    R.setSize(st.cssW, st.cssH, false);
    st.W = Math.round(st.cssW * st.DPR);
    st.H = Math.round(st.cssH * st.DPR);
    st.s = Math.min(st.cssW / STAGE_W, st.cssH / STAGE_H);
    st.ox = (st.cssW - STAGE_W * st.s) / 2;
    st.oy = (st.cssH - STAGE_H * st.s) / 2;
  }

  /** Feed the raw frame time (s). Returns true when the cap just dropped and a resize is due. */
  track(raw: number, st: Stage): boolean {
    this.ema += (raw - this.ema) * 0.05;
    if (this.ema > 0.03 && st.DPR > 1) {
      if ((this.slowFor += raw) > 1.5) {
        this.dprCap = 1;
        this.slowFor = 0;
        return true;
      }
    } else this.slowFor = 0;
    return false;
  }
}
