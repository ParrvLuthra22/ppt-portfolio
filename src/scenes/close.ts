import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
} from "three";
import { notes, profile, scenes } from "@/content";
import { clamp, io3, lin, mulberry, out3 } from "@/engine/math";
import { DIM, FAINT, FONT, font, para, scrim, words } from "@/engine/text";
import type { ExploreTarget, SceneFactory, StageLink } from "@/engine/types";

/* SCENE: 52 pillars, the body of work and how to reach me. Unchanged from legacy except where noted. */
export const createClose: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.contact;
  const scene = new Scene();
  scene.background = new Color(0x030304);
  const cam = new PerspectiveCamera(30, 1, 0.05, 80);
  const C = 13,
    Rr = 4,
    N = C * Rr,
    SP = 0.62,
    rng = mulberry(52);
  const geo = ctx.track(new BoxGeometry(1, 1, 1));
  geo.translate(0, 0.5, 0);
  const ord = new Float32Array(N),
    hack = new Float32Array(N),
    seed = new Float32Array(N);
  const hackIdx = new Set<number>();
  while (hackIdx.size < 12) hackIdx.add(Math.floor(rng() * N));
  const vs = `in vec3 position,normal; in mat4 instanceMatrix; in float aOrd,aHack,aSeed; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uHack,uHi;
    out vec3 vN,vW,vL; out float vO,vH,vS,vHi; void main(){ vHi=float(gl_InstanceID)==uHi?1.:0.; vec3 p=position; p.y*=1.+.75*uHack*aHack; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vN=normal; vL=position; vO=aOrd; vH=aHack; vS=aSeed; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const fs = `in vec3 vN,vW,vL; in float vO,vH,vS,vHi; uniform float uT,uHack,uDim,uFade,uTime; uniform vec3 uCam;
    void main(){ vec3 n=normalize(vN); float on=clamp((uT-vO*.86)/.12,0.,1.); vec3 bone=vec3(1.,.93,.84), red=vec3(1.,.26,.12); vec3 tint=mix(bone,red,vH*uHack);
      vec3 L=normalize(vec3(-.6,.5,.62)); float dif=max(dot(n,L),0.);
      vec3 c=vec3(.0032,.0035,.0042)*(.4+1.6*dif);
      float yl=clamp(vL.y,0.,1.); float side=1.-step(.5,abs(n.y));
      float ex=abs(n.x)>.5?abs(vL.z):abs(vL.x); float edge=smoothstep(.45,.5,ex)*side;
      c+=tint*on*(.0015+.05*pow(yl,6.))*side;
      c+=tint*edge*on*.55*(.08+.92*yl*yl);
      float sx=(yl-(on*1.15-.08))*16.; float scan=exp(-sx*sx)*(1.-on*on)*side; c+=tint*scan*2.5;
      if(n.y>.5) c+=tint*on*(1.6+1.4*vH*uHack)*(.85+.15*sin(uTime*2.+vS*40.));
      float d=length(vW-uCam); c*=exp(-max(d-6.,0.)*.09); if(uDim<.5) c*=exp(-abs(vW.y)*2.4); c*=uDim*uFade*(1.+.8*vHi); o=vec4(c,1.); }`;
  const mk = (dim: number, mirror: boolean) =>
    ctx.raw(
      vs,
      fs,
      { uT: { value: 0 }, uHack: { value: 0 }, uHi: { value: -1 }, uDim: { value: dim }, uFade: { value: 1 }, uTime: { value: 0 }, uCam: { value: new Vector3() } },
      mirror ? { side: DoubleSide, transparent: true, blending: AdditiveBlending, depthWrite: false } : {},
    );
  const mats = [mk(1, false), mk(0.18, true)];
  const g2 = ctx.track(geo.clone());
  for (let i = 0; i < N; i++) {
    const c = i % C,
      r = Math.floor(i / C);
    ord[i] = (c + r * 0.35 + rng() * 0.6) / (C + 2);
    hack[i] = hackIdx.has(i) ? 1 : 0;
    seed[i] = rng();
  }
  [geo, g2].forEach((g) => {
    g.setAttribute("aOrd", new InstancedBufferAttribute(ord, 1));
    g.setAttribute("aHack", new InstancedBufferAttribute(hack, 1));
    g.setAttribute("aSeed", new InstancedBufferAttribute(seed, 1));
  });
  const pil = new InstancedMesh(geo, mats[0], N),
    mir = new InstancedMesh(g2, mats[1], N);
  const m4 = new Matrix4();
  const tops: Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const c = i % C,
      r = Math.floor(i / C);
    const h = 0.75 + rng() * 0.7;
    const at = new Vector3((c - (C - 1) / 2) * SP + (r % 2) * 0.12, 0, (r - (Rr - 1) / 2) * SP * 1.25);
    tops.push(at.clone().setY(h));
    m4.compose(at, new Quaternion(), new Vector3(0.2, h, 0.2));
    pil.setMatrixAt(i, m4);
    mir.setMatrixAt(i, m4);
  }
  const mg = new Group();
  mg.scale.y = -1;
  mg.add(mir);
  scene.add(mg, pil);
  pil.frustumCulled = mir.frustumCulled = false;
  const floorMat = ctx.raw(
    `in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    `in vec3 vW; uniform float uG; void main(){ vec2 g=abs(fract(vW.xz/.62*vec2(1.,.8)+.5)-.5); float px=fwidth(vW.x)*2.; float line=smoothstep(px,0.,min(g.x,g.y)*.62)*exp(-length(vW.xz)*.18); float n=vn(vW.xz*30.); o=vec4(vec3(.5,.48,.45)*line*.06*uG+vec3(.003)*n,.84); }`,
    { uG: { value: 0 } },
    { transparent: true, depthWrite: false },
  );
  const floor = new Mesh(new PlaneGeometry(60, 60), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const p0 = new Vector3(),
    l0 = new Vector3(),
    p1 = new Vector3(),
    l1 = new Vector3();
  let ghBox: StageLink[] | null = null;
  /* ---- Explore mode: one hotspot per pillar; the twelve red ones are hackathons ---- */
  let lightP = 0;
  const targets: ExploreTarget[] = tops.map((top, i) => ({
    id: `pillar-${i}`,
    hit: pil,
    instanceId: i,
    anchor: (out) => out.copy(top).setY(top.y * (1 + 0.75 * mats[0].uniforms.uHack.value * hack[i]) + 0.12),
    info: () => ({ ...(hack[i] ? copy.hotspots.hackathon : copy.hotspots.project) }),
  }));
  const { stats, motto } = profile;
  return {
    key: "contact",
    exp: 1.15,
    bloom: 0.55,
    beats: [
      { dur: 3.4, hold: 2.2 },
      { dur: 2.4, hold: 3.2 },
      { dur: 2.8, hold: Infinity },
    ],
    notes: notes.contact,
    explore: {
      cam,
      pivot: (out) => out.set(0, 0.5, 0),
      limits: () => ({ minDist: 2.5, maxDist: 16, minPolar: 0.2, maxPolar: 1.42, floorY: 0.15 }),
      // a pillar counts once it has risen (the shader's own switch-on)
      targets: () => targets.filter((_, i) => lightP * 1.02 > ord[i] * 0.86 + 0.06),
      highlight(id) {
        for (const m of mats) m.uniforms.uHi.value = id === null ? -1 : +id.slice(7);
      },
      syncCamera() {
        for (const m of mats) m.uniforms.uCam.value.copy(cam.position);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      const t = S.at; // ambient: shimmer, slow orbit
      lightP = S.k(0, 0.3, 3.2, lin);
      const hk = S.k(1, 0.2, 1.6, io3),
        up = S.k(2, 0, 2.8, io3);
      for (const m of mats) {
        const u = m.uniforms;
        u.uT.value = lightP * 1.02;
        u.uHack.value = hk;
        u.uTime.value = t;
        u.uFade.value = 1;
      }
      floorMat.uniforms.uG.value = clamp(lightP * 2);
      const orb = t * 0.035;
      p0.set(-1.6 + Math.sin(orb) * 0.5 + S.mouse.x * 0.3, 1.25 + S.mouse.y * 0.1, 8.6);
      l0.set(-3.9, 1.15, 0);
      p1.set(S.mouse.x * 0.3, 2.3 + S.mouse.y * 0.1, 13.5);
      l1.set(0, 2.05, 0);
      cam.position.lerpVectors(p0, p1, up);
      const lk = l0.clone().lerp(l1, up);
      cam.lookAt(lk);
      cam.fov = ctx.fitFov(30);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      // Deviation from legacy: uCam is set after the camera is positioned (legacy set it first, one frame stale).
      for (const m of mats) m.uniforms.uCam.value.copy(cam.position);
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const a = S.k(0, 0.3, 3.2, lin),
        b = S.k(1, 0.3, 2.2, lin),
        c = S.k(2, 0.9, 2.8, lin);
      const out01 = 1 - S.k(2, 0, 0.8, lin);
      scrim(g, "left", Math.max(a, b) * 0.65 * out01);
      const n = Math.round(stats.projects * out3(clamp(a * 1.05)));
      words(g, String(n), 132, 400, { family: FONT.serif, size: 230, ls: -6, rise: 0 }, clamp(a * 4) * out01);
      words(g, copy.projectsCaption, 146, 470, { size: 40, weight: 300, color: DIM }, S.k(0, 1.2, 2.6, lin) * out01);
      words(g, copy.hackathonsLine, 140, 640, { family: FONT.serif, size: 96, ls: -1, color: "#ff6a50" }, b * out01);
      para(g, copy.hackathonRecord, 146, 700, 640, { size: 26, weight: 300, color: DIM }, S.k(1, 0.8, 2.4, lin) * out01);
      words(g, motto.line, 960, 300, { family: FONT.serif, italic: true, size: 156, ls: -2, align: "center", stagger: 0.3 }, c);
      words(g, motto.translation, 960, 364, { size: 30, weight: 300, color: DIM, align: "center" }, S.k(2, 1.4, 2.8, lin));
      // contact row: the email stays visible as text; link() puts real anchors over all three
      const e = S.k(2, 1.8, 3.2, lin);
      const items = copy.links;
      font(g, { size: 28, weight: 500 });
      const GAP = 64;
      const ws = items.map((it) => g.measureText(it.label).width);
      let x = 960 - (ws.reduce((p, q) => p + q, 0) + GAP * (items.length - 1)) / 2;
      const boxes: StageLink[] = [];
      items.forEach((it, i) => {
        words(g, it.label, x, 930, { size: 28, weight: 500, rise: 6 }, clamp(e * 1.4 - i * 0.15));
        boxes.push({ x, y: 900, w: ws[i], h: 42, href: it.href, label: it.ariaLabel });
        if (i < items.length - 1) words(g, "·", x + ws[i] + GAP / 2, 930, { size: 28, color: FAINT, align: "center", rise: 6 }, e);
        x += ws[i] + GAP;
      });
      words(g, copy.footer, 960, 980, { size: 21, color: FAINT, align: "center", rise: 6 }, e);
      ghBox = e > 0.6 ? boxes : null;
    },
    link() {
      return ghBox;
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
