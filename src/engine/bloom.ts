import type { WebGLRenderTarget } from "three";
import type { PostPasses } from "./passes";
import type { Targets } from "./targets";

/** Bright-pass into bA, then two separable blur rounds ending in bC. Unchanged from legacy. */
export function bloom({ bright, blur }: PostPasses, t: Targets, src: WebGLRenderTarget): void {
  const { bA, bB, bC } = t;
  bright.u.tA.value = src.texture;
  bright.render(bA);
  blur.u.tA.value = bA.texture;
  blur.u.uD.value.set(2 / bB.width, 0);
  blur.render(bB);
  blur.u.tA.value = bB.texture;
  blur.u.uD.value.set(0, 2 / bB.height);
  blur.render(bC);
  blur.u.tA.value = bC.texture;
  blur.u.uD.value.set(4 / bB.width, 0);
  blur.render(bB);
  blur.u.tA.value = bB.texture;
  blur.u.uD.value.set(0, 4 / bB.height);
  blur.render(bC);
}
