import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { notes, profile, scenes } from "@/content";
import { io3, lin } from "@/engine/math";
import { DIM, FAINT, FONT, scrim, words } from "@/engine/text";
import type { SceneFactory } from "@/engine/types";

/* SCENE 1: the name, over a night sea. Shader, camera and timings unchanged from legacy. */
export const createIntro: SceneFactory = (ctx) => {
  const { stage } = ctx;
  const copy = scenes.intro;
  const cam = new PerspectiveCamera(32, 1, 0.1, 200);
  const sea = ctx.pass(
    `uniform mat4 uInv; uniform vec3 uC,uMoon; uniform float uT;
  vec3 sky(vec3 d){ float h=d.y; float m=max(dot(d,uMoon),0.);
    vec3 c=mix(vec3(.020,.024,.034),vec3(.004,.005,.009),smoothstep(0.,.45,h));
    c+=vec3(.030,.035,.048)*exp(-abs(h)*22.)+vec3(.05,.055,.065)*exp(-abs(h)*160.);
    c+=vec3(.92,.94,1.)*(smoothstep(.99994,.99997,m)*14.+pow(m,900.)*.5+pow(m,60.)*.07+pow(m,8.)*.02);
    if(h>0.){ vec2 q=d.xz/(h+.06); float n=fbm(q*vec2(.28,1.1)+vec2(uT*.012,0.)); float cl=smoothstep(.46,.78,n)*smoothstep(.0,.05,h)*smoothstep(.32,.08,h);
      vec3 lc=vec3(.012,.014,.018)+vec3(.30,.32,.36)*pow(m,30.); c=mix(c,lc,cl*.7); }
    if(h>.015){ vec2 sp=d.xz/(h+.35)*260.; vec2 id=floor(sp); float r=h12(id); vec2 f=fract(sp)-.5-(vec2(h12(id+3.),h12(id+7.))-.5)*.6;
      c+=vec3(.75,.82,1.)*smoothstep(.09,.0,length(f))*step(.988,r)*(.45+.55*sin(uT*1.7+r*80.))*smoothstep(.015,.25,h)*.9; }
    return c; }
  vec3 nrm(vec2 p,float t,float dist){ vec2 g=vec2(0.);
    for(int i=0;i<7;i++){ float fi=float(i); float an=fi*1.71+.4; vec2 dir=normalize(vec2(cos(an),sin(an)*.55+.55)); float k=.32*pow(1.58,fi); float a=.13/pow(1.72,fi); float ph=dot(dir,p)*k+t*sqrt(9.8*k)*.5+fi*2.7; g+=dir*k*a*cos(ph); }
    float df=exp(-dist*.05); float e=.04; vec2 pp=p*1.5+vec2(t*.12,t*.05); float n0=fbm(pp);
    g+=vec2(fbm(pp+vec2(e,0.))-n0,fbm(pp+vec2(0.,e))-n0)/e*.05*df;
    return normalize(vec3(-g.x,1.,-g.y)); }
  void main(){ vec4 f=uInv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(f.xyz/f.w-uC); vec3 c;
    if(d.y>-.0004){ c=sky(d); }
    else { float t=-uC.y/d.y; vec3 p=uC+d*t; vec3 n=nrm(p.xz,uT,t); n=normalize(mix(n,vec3(0,1,0),smoothstep(25.,120.,t)*.55));
      vec3 r=reflect(d,n); r.y=abs(r.y)+.002; float fr=.02+.98*pow(1.-max(dot(-d,n),0.),5.);
      c=mix(vec3(.0012,.0022,.0040),sky(r),fr);
      float gl=pow(max(dot(r,uMoon),0.),2600.); c+=vec3(.9,.95,1.)*gl*28.*fr*(.4+1.4*vn(p.xz*vec2(9.,3.)+uT*.7));
      c=mix(c,sky(normalize(vec3(d.x,.001,d.z))),1.-exp(-t*.010)); }
    o=vec4(c,1.); }`,
    { uInv: new Matrix4(), uC: new Vector3(), uMoon: new Vector3(0.42, 0.045, -1).normalize(), uT: 0 },
  );
  const look = new Vector3();
  return {
    key: "intro",
    exp: 1.05,
    bloom: 0.32,
    beats: [
      { dur: 3.4, hold: 2.6 },
      { dur: 2.2, hold: 3.4 },
    ],
    notes: notes.intro,
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(32);
      const rise = S.k(1, 0, 2.2, io3);
      cam.position.set(S.mouse.x * 0.25, 1.35 + rise * 0.35 + S.mouse.y * 0.08, -S.t * 0.35);
      look.set(S.mouse.x * 0.6, 1.05 + rise * 0.55, cam.position.z - 12);
      cam.lookAt(look);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      sea.u.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();
      sea.u.uC.value.copy(cam.position);
      sea.u.uT.value = S.at;
    },
    render(rt) {
      sea.render(rt, false);
    },
    text(g, S) {
      const a0 = S.k(0, 0.5, 2.4, lin),
        a1 = S.k(0, 1.5, 3.2, lin);
      scrim(g, "left", Math.max(a0, S.k(1, 0, 1)) * 0.7);
      words(g, profile.name, 140, 370, { family: FONT.serif, size: 176, ls: -2, stagger: 0.35 }, a0);
      words(g, profile.headline, 146, 452, { size: 36, weight: 300, color: DIM, stagger: 0.5 }, a1);
      const b = S.k(1, 0.2, 1.8, lin);
      words(g, copy.tagline, 146, 560, { family: FONT.serif, italic: true, size: 44, stagger: 0.5 }, b);
      words(g, copy.footer, 146, 960, { size: 22, color: FAINT, stagger: 0.3, ls: 0.2 }, S.k(1, 0.8, 2.2, lin));
    },
    dispose() {
      ctx.dispose();
    },
  };
};
