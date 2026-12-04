import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Points, Vector3, type Object3D, type PerspectiveCamera } from "three";
import { mulberry } from "./math";
import type { SceneContext } from "./types";

/* Shared 3D helpers for the scenes; GLSL copied verbatim from legacy. */

export const VW = `in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW; out vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const PV = `in vec3 position; in float aS,aA,aR; uniform mat4 modelViewMatrix,projectionMatrix; uniform float uScale,uSize; out float vA,vR; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uSize*aS*uScale/max(-mv.z,.05),1.,250.); vA=aA; vR=aR; }`;
export const PF = `in float vA,vR; uniform vec3 uCol; void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d)*4.; float a=exp(-r*5.)*(1.-smoothstep(.75,1.,r)); vec3 col=mix(uCol,vec3(1.,.27,.11)*1.6,vR); o=vec4(col*a*vA,1.); }`;

/** Soft additive point sprites. pos/s/a/r are live attribute arrays; call dirty() after editing. */
export function points(ctx: SceneContext, n: number, size = 0.05, col: [number, number, number] = [1, 0.94, 0.86]) {
  const g = ctx.track(new BufferGeometry());
  const pos = new Float32Array(n * 3),
    s = new Float32Array(n).fill(1),
    a = new Float32Array(n).fill(1),
    r = new Float32Array(n);
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aS", new BufferAttribute(s, 1));
  g.setAttribute("aA", new BufferAttribute(a, 1));
  g.setAttribute("aR", new BufferAttribute(r, 1));
  const m = ctx.raw(
    PV,
    PF,
    { uScale: { value: 1 }, uSize: { value: size }, uCol: { value: new Vector3(...col) } },
    { transparent: true, blending: AdditiveBlending, depthWrite: false },
  );
  const obj = new Points(g, m);
  obj.frustumCulled = false;
  return {
    obj,
    pos,
    s,
    a,
    r,
    u: m.uniforms,
    dirty() {
      for (const k of ["position", "aS", "aA", "aR"]) g.attributes[k].needsUpdate = true;
    },
    scale(cam: PerspectiveCamera) {
      m.uniforms.uScale.value = ctx.stage.H / (2 * Math.tan((cam.fov * Math.PI) / 360));
    },
  };
}

export type PointCloud = ReturnType<typeof points>;

/** box: [x0, x1, y0, y1, z0, z1]. */
export function dust(ctx: SceneContext, n: number, box: readonly number[], seed: number, size = 0.03, bright = 0.5): PointCloud {
  const p = points(ctx, n, size),
    rng = mulberry(seed);
  for (let i = 0; i < n; i++) {
    p.pos[i * 3] = box[0] + rng() * (box[1] - box[0]);
    p.pos[i * 3 + 1] = box[2] + rng() * (box[3] - box[2]);
    p.pos[i * 3 + 2] = box[4] + rng() * (box[5] - box[4]);
    p.s[i] = 0.3 + rng() * 0.9;
    p.a[i] = bright * (0.15 + rng() * 0.85);
  }
  p.dirty();
  return p;
}

/**
 * An invisible mesh to raycast Explore-mode hotspots against, for things drawn
 * as points or hairlines. Raycasting ignores visibility; rendering doesn't.
 * Freed with the scene (ctx.dispose(root) frees everything under root).
 */
export function proxy(geo: BufferGeometry): Mesh {
  const m = new Mesh(geo, new MeshBasicMaterial());
  m.visible = false;
  return m;
}

/** A reflected copy of a mesh/group under a floor plane at y = fy. */
export function mirrorOf(obj: Object3D, fy: number): Group {
  const g = new Group();
  g.scale.y = -1;
  g.position.y = 2 * fy;
  g.add(obj);
  return g;
}

const fwd = new Vector3();
const right = new Vector3();
/** Look point shifted so the subject sits off-centre (k > 0 pushes the subject left on screen). */
export function aimOffset(cam: PerspectiveCamera, pos: Vector3, target: Vector3, k: number, out: Vector3): Vector3 {
  const d = pos.distanceTo(target);
  const halfW = Math.tan((cam.fov * Math.PI) / 360) * d * cam.aspect;
  fwd.copy(target).sub(pos).normalize();
  right.set(-fwd.z, 0, fwd.x).normalize();
  return out.copy(target).addScaledVector(right, k * halfW);
}
