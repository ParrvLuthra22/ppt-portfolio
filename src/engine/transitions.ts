import { Vector2, type Texture, type WebGLRenderTarget } from "three";
import { pass, type GL, type Pass, type Tracker } from "./passes";

/* GLSL copied verbatim from legacy/index.html. */
const FRAG = {
  scan: `uniform sampler2D tA,tB; uniform float p,uT; uniform vec2 uRes;
    void main(){ float e=p*p*(3.-2.*p); float line=1.08-e*1.16; float d=vUv.y-line; float near=exp(-abs(d)*14.);
      float jit=(h12(vec2(floor(vUv.y*uRes.y*.2),floor(uT*40.)))-.5)*.03*near; vec2 uv=vUv+vec2(jit,0.);
      vec3 a=texture(tA,uv).rgb*(1.-.5*near);
      float ca=.006*near; vec3 b=vec3(texture(tB,uv+vec2(ca,0.)).r,texture(tB,uv).g,texture(tB,uv-vec2(ca,0.)).b);
      float m=smoothstep(-.002,.002,d); vec3 c=mix(a,b,m);
      c+=vec3(.78,.95,1.)*(exp(-abs(d)*900.)*.9+exp(-abs(d)*60.)*.10);
      c*=.96+.04*sin(vUv.y*uRes.y*1.2)*near; o=vec4(c,1.); }`,
  burn: `uniform sampler2D tA,tB; uniform float p,uAsp;
    void main(){ vec2 q=vUv*vec2(uAsp,1.); float n=vUv.x*.78+fbm(q*1.7)*.42+fbm(q*9.)*.07; float thr=p*1.42-.08; float e=n-thr;
      float m=smoothstep(-.006,.006,e); vec3 b=texture(tB,vUv).rgb, a=texture(tA,vUv).rgb;
      a*=mix(1.,.08,smoothstep(.07,.0,e)); b*=smoothstep(-.12,-.0,e)*0.+1.-.6*smoothstep(-.10,0.,e); vec3 c=mix(b,a,m);
      float on=step(.001,p)*step(p,.999); c+=vec3(1.,.29,.11)*exp(-abs(e)*120.)*.85*on+vec3(1.,.86,.72)*exp(-abs(e)*600.)*.9*on;
      o=vec4(c,1.); }`,
  glitch: `uniform sampler2D tA,tB; uniform float p,uT; uniform vec2 uRes;
    void main(){ vec2 uv=vUv; float row=floor(uv.y*22.); float col=floor(uv.x*(3.+floor(h12(vec2(row,3.))*6.)));
      float thr=h12(vec2(row,col))*.8+.1; float s=step(thr,p);
      float act=sin(3.14159*p); act*=act; float k=h12(vec2(row,floor(uT*18.)));
      vec2 off=vec2((k-.5)*.10*act*step(.55,k),0.); float ca=.010*act;
      vec3 a=vec3(texture(tA,uv+off+vec2(ca,0.)).r,texture(tA,uv+off).g,texture(tA,uv+off-vec2(ca,0.)).b);
      vec3 b=vec3(texture(tB,uv-off+vec2(ca,0.)).r,texture(tB,uv-off).g,texture(tB,uv-off-vec2(ca,0.)).b);
      vec3 c=mix(a,b,s);
      c+=vec3(.8,.95,1.)*act*.07*step(.94,h12(vec2(row*7.,floor(uT*30.))));
      c*=1.-.22*act*step(.5,fract(uv.y*uRes.y*.25)); o=vec4(c,1.); }`,
  ripple: `uniform sampler2D tA,tB; uniform float p,uAsp;
    void main(){ vec2 q=(vUv-vec2(.64,.5))*vec2(uAsp,1.); float d=length(q); float sp=p*p*(3.-2.*p); float R=sp*2.2; float e=d-R;
      float w=exp(-e*e*30.); vec2 dir=d>0.?q/d:vec2(0.); vec2 off=dir*w*.025*sin(e*50.)/vec2(uAsp,1.);
      vec3 a=texture(tA,vUv+off).rgb*(1.-.35*sp), b=texture(tB,vUv-off*.5).rgb; float m=smoothstep(.015,-.015,e);
      vec3 c=mix(a,b,m); float on=step(.001,p)*step(p,.999); c+=vec3(1.,.95,.88)*(exp(-e*e*2500.)*.65+w*.04)*on; o=vec4(c,1.); }`,
  pixel: `uniform sampler2D tA,tB; uniform float p,uAsp; uniform vec2 uRes;
    void main(){ float k=1.-abs(p*2.-1.); k=k*k*(3.-2.*k); float cells=mix(uRes.y,14.,k); vec2 gq=vec2(cells*uAsp,cells); vec2 id=floor(vUv*gq); vec2 uv=k<.02?vUv:(id+.5)/gq;
      float r=h12(id); float m=clamp((p-.5)*3.+(r-.5)*1.2*k+.5,0.,1.); m=step(.5,m);
      vec3 c=mix(texture(tA,uv).rgb,texture(tB,uv).rgb,m); vec2 f=abs(fract(vUv*gq)-.5); c*=1.-.25*k*step(.46,max(f.x,f.y)); o=vec4(c,1.); }`,
  iris: `uniform sampler2D tA,tB; uniform float p,uAsp;
    void main(){ vec2 q=(vUv-vec2(.5,.45))*vec2(uAsp,1.); float d=length(q); float sp=p*p*(3.-2.*p); float R=sp*1.25; float e=d-R;
      float m=smoothstep(.005,-.005,e); vec3 a=texture(tA,vUv).rgb*(1.-.6*sp), b=texture(tB,vUv).rgb; vec3 c=mix(a,b,m);
      float on=step(.001,p)*step(p,.999); c+=vec3(1.,.29,.11)*exp(-abs(e)*80.)*.55*on+vec3(1.,.9,.8)*exp(-abs(e)*700.)*.8*on; o=vec4(c,1.); }`,
  slide: `uniform sampler2D tA,tB; uniform float p;
    void main(){ float e=p<.5?4.*p*p*p:1.-pow(-2.*p+2.,3.)/2.; float v=sin(3.14159*p); vec3 c=vec3(0.);
      for(int i=0;i<8;i++){ float s=e-float(i)*.0028*v; vec2 ua=vUv+vec2(s,0.); vec3 col=ua.x<1.?texture(tA,ua).rgb:texture(tB,ua-vec2(1.,0.)).rgb; c+=col; }
      c/=8.; float seam=vUv.x-(1.-e); c+=vec3(1.,.95,.9)*exp(-seam*seam*20000.)*v*.6; o=vec4(c,1.); }`,
} as const;

const DUR = { scan: 1.7, burn: 2.2, glitch: 1.3, ripple: 1.8, pixel: 1.6, iris: 1.9, slide: 1.5 } as const;

export type TransitionName = keyof typeof FRAG;

const blank = () => ({ tA: null as Texture | null, tB: null as Texture | null, p: 0, uT: 0, uAsp: 1, uRes: new Vector2(1, 1) });

export interface TransitionPass {
  dur: number;
  p: Pass<ReturnType<typeof blank>>;
  /** Blend a -> b at progress p (0..1) to the screen. */
  draw(a: WebGLRenderTarget, b: WebGLRenderTarget, p: number, clock: number, W: number, H: number): void;
}

export type Transitions = Record<TransitionName, TransitionPass>;

/** All seven transitions. Uniforms a shader doesn't declare are simply not uploaded. */
export function createTransitions(gl: GL, tracker: Tracker): Transitions {
  const out = {} as Transitions;
  for (const name of Object.keys(FRAG) as TransitionName[]) {
    const p = pass(gl, tracker, FRAG[name], blank());
    out[name] = {
      dur: DUR[name],
      p,
      draw(a, b, prog, clock, W, H) {
        p.u.tA.value = a.texture;
        p.u.tB.value = b.texture;
        p.u.p.value = prog;
        p.u.uT.value = clock;
        p.u.uRes.value.set(W, H);
        p.u.uAsp.value = W / H;
        p.render(null);
      },
    };
  }
  return out;
}

export const transitionDuration = (name: TransitionName): number => DUR[name];

/** prefers-reduced-motion stand-in for every transition: a plain crossfade. Not in legacy. */
export const CROSSFADE_DUR = 0.3;

export function createCrossfade(gl: GL, tracker: Tracker): TransitionPass {
  const p = pass(gl, tracker, `uniform sampler2D tA,tB; uniform float p; void main(){ o=vec4(mix(texture(tA,vUv).rgb,texture(tB,vUv).rgb,p),1.); }`, blank());
  return {
    dur: CROSSFADE_DUR,
    p,
    draw(a, b, prog) {
      p.u.tA.value = a.texture;
      p.u.tB.value = b.texture;
      p.u.p.value = prog;
      p.render(null);
    },
  };
}
