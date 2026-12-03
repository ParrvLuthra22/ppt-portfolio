import { HalfFloatType, LinearFilter, WebGLRenderTarget } from "three";

export interface RTOptions {
  depth?: boolean;
  samples?: number;
}

export const mkRT = (w: number, h: number, o: RTOptions = {}): WebGLRenderTarget =>
  new WebGLRenderTarget(w, h, {
    type: HalfFloatType,
    depthBuffer: !!o.depth,
    samples: o.samples || 0,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });

/** Two HDR slots (depth, MSAA 4), two LDR slots, and the bloom chain at 1/2 and 1/4 size. */
export interface Targets {
  hdr: [WebGLRenderTarget, WebGLRenderTarget];
  ldr: [WebGLRenderTarget, WebGLRenderTarget];
  bA: WebGLRenderTarget;
  bB: WebGLRenderTarget;
  bC: WebGLRenderTarget;
}

export function disposeTargets(t: Targets | null): void {
  if (!t) return;
  [...t.hdr, ...t.ldr, t.bA, t.bB, t.bC].forEach((r) => r.dispose());
}

export function buildTargets(old: Targets | null, W: number, H: number): Targets {
  disposeTargets(old);
  return {
    hdr: [mkRT(W, H, { depth: true, samples: 4 }), mkRT(W, H, { depth: true, samples: 4 })],
    ldr: [mkRT(W, H), mkRT(W, H)],
    bA: mkRT(W >> 1, H >> 1),
    bB: mkRT(W >> 2, H >> 2),
    bC: mkRT(W >> 2, H >> 2),
  };
}
