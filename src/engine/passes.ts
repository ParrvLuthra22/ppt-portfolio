import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  OrthographicCamera,
  RawShaderMaterial,
  Scene,
  Vector2,
  type IUniform,
  type ShaderMaterialParameters,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

/* GLSL below is copied verbatim from legacy/index.html. Do not reformat. */

export const FSV = `precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const NOISE = `
float h12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,v=0.; for(int i=0;i<5;i++){ v+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
`;
export const N3 = `float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+1.),f.x),f.y),f.z); }
`;

export interface Disposable {
  dispose(): void;
}

/** Collects GPU resources so a scene or the engine can free them in one call. */
export class Tracker {
  private items = new Set<Disposable>();
  track<D extends Disposable>(d: D): D {
    this.items.add(d);
    return d;
  }
  dispose(): void {
    for (const d of this.items) d.dispose();
    this.items.clear();
  }
}

/** Shared fullscreen-triangle geometry and camera for every pass. */
export interface GL {
  R: WebGLRenderer;
  tri: BufferGeometry;
  ortho: OrthographicCamera;
}

export function createGL(R: WebGLRenderer, tracker: Tracker): GL {
  const tri = tracker.track(new BufferGeometry());
  tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return { R, tri, ortho: new OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}

export type Uniforms<T> = { [K in keyof T]: { value: T[K] } };

export interface Pass<T> {
  u: Uniforms<T>;
  mat: RawShaderMaterial;
  scene: Scene;
  render(target: WebGLRenderTarget | null, clear?: boolean): void;
}

/** A fullscreen fragment pass. `uniforms` are plain values; they're wrapped as {value}. */
export function pass<T extends Record<string, unknown>>(
  gl: GL,
  tracker: Tracker,
  frag: string,
  uniforms: T,
  opts: ShaderMaterialParameters = {},
): Pass<T> {
  const u: Record<string, IUniform> = {};
  for (const k in uniforms) u[k] = { value: uniforms[k] };
  const mat = tracker.track(
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: FSV,
      fragmentShader: "precision highp float;\nin vec2 vUv; out vec4 o;\n" + NOISE + frag,
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      ...opts,
    }),
  );
  const mesh = new Mesh(gl.tri, mat);
  mesh.frustumCulled = false;
  const sc = new Scene();
  sc.add(mesh);
  return {
    u: mat.uniforms as Uniforms<T>,
    mat,
    scene: sc,
    render(target, clear = true) {
      gl.R.setRenderTarget(target);
      if (clear) gl.R.clear();
      gl.R.render(sc, gl.ortho);
    },
  };
}

export type RawMaterial<U> = RawShaderMaterial & { uniforms: U };

/** A RawShaderMaterial with the legacy GLSL3 preamble and NOISE helpers. */
export function raw<U extends Record<string, IUniform>>(
  tracker: Tracker,
  vs: string,
  fs: string,
  uniforms: U,
  opts: ShaderMaterialParameters = {},
): RawMaterial<U> {
  return tracker.track(
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: "precision highp float;\n" + vs,
      fragmentShader: "precision highp float;\nout vec4 o;\n" + NOISE + fs,
      uniforms,
      ...opts,
    }),
  ) as RawMaterial<U>;
}

/* bloom + grade. The isnan/isinf guards and the clamp to 64 stay: a negative
   pow() base once produced NaN blocks that bloom spread across the frame. */
export function createPostPasses(gl: GL, tracker: Tracker) {
  const bright = pass(
    gl,
    tracker,
    `uniform sampler2D tA; uniform float uThr; void main(){ vec3 c=texture(tA,vUv).rgb; if(any(isnan(c))||any(isinf(c))) c=vec3(0.); c=clamp(c,0.,64.); float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uThr,uThr+.9,l),1.); }`,
    { tA: null as Texture | null, uThr: 0.85 },
  );
  const blur = pass(
    gl,
    tracker,
    `uniform sampler2D tA; uniform vec2 uD; void main(){ vec3 s=texture(tA,vUv).rgb*.227027; s+=(texture(tA,vUv+uD*1.3846).rgb+texture(tA,vUv-uD*1.3846).rgb)*.316216; s+=(texture(tA,vUv+uD*3.2308).rgb+texture(tA,vUv-uD*3.2308).rgb)*.070270; o=vec4(s,1.); }`,
    { tA: null as Texture | null, uD: new Vector2() },
  );
  const post = pass(
    gl,
    tracker,
    `uniform sampler2D tC,tB,tT; uniform float uExp,uBloom,uVig,uGrain,uTime; uniform vec2 uRes;
 vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
 void main(){ vec3 c=texture(tC,vUv).rgb*uExp+texture(tB,vUv).rgb*uBloom; if(any(isnan(c))) c=vec3(0.); c=aces(max(c,0.)); c=pow(c,vec3(1./2.2));
  vec2 q=(vUv-.5)*vec2(uRes.x/uRes.y,1.); c*=1.-uVig*smoothstep(.35,1.25,length(q));
  c+=(h12(gl_FragCoord.xy+fract(uTime*7.)*517.)-.5)*uGrain;
  vec4 t=texture(tT,vUv); c=mix(c,t.rgb,t.a); o=vec4(c,1.); }`,
    {
      tC: null as Texture | null,
      tB: null as Texture | null,
      tT: null as Texture | null,
      uExp: 1,
      uBloom: 0.5,
      uVig: 0.35,
      uGrain: 0.03,
      uTime: 0,
      uRes: new Vector2(1, 1),
    },
  );
  const copy = pass(gl, tracker, `uniform sampler2D tA; void main(){ o=vec4(texture(tA,vUv).rgb,1.); }`, {
    tA: null as Texture | null,
  });
  return { bright, blur, post, copy };
}

export type PostPasses = ReturnType<typeof createPostPasses>;
