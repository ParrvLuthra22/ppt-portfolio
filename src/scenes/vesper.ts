import { AdditiveBlending, Color, IcosahedronGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, TorusGeometry, Vector3 } from "three";
import { vesperLive } from "@/demos/vesper/state";
import type { ExploreTarget } from "@/engine/types";
import { friday, notes, scenes, ui, vesper } from "@/content";
import { aimOffset, points, proxy, VW } from "@/engine/helpers";
import { clamp, io3, lin, mulberry, out3 } from "@/engine/math";
import { N3 } from "@/engine/passes";
import { BONE, DIM, FAINT, FONT, RED, demoTag, eyebrow, font, para, rrect, scrim, stack, words } from "@/engine/text";
import type { SceneFactory } from "@/engine/types";
import { BEATS } from "./beats";

/* SCENE: Vesper (and Friday before it), a voice you can talk to. Unchanged from legacy. */
export const createVesper: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.vesper;
  const demo = copy.demo;
  const scene = new Scene();
  scene.background = new Color(0x020203);
  const cam = new PerspectiveCamera(30, 1, 0.05, 80);
  const orbVS =
    N3 +
    `in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uT,uAmp; out vec3 vW,vN,vP,vS; out float vD;
    float disp(vec3 p){ float n=n3(p*1.6+vec3(0.,uT*.35,uT*.2))*.6+n3(p*3.7-vec3(uT*.7,0.,0.))*.3+n3(p*8.+uT*1.3)*.1; float band=sin(p.y*7.+uT*5.)*.5+.5; return (n-.5)*(.07+uAmp*.36)+band*uAmp*.05; }
    vec3 f(vec3 p){ p=normalize(p); return p*(1.+disp(p)); }
    void main(){ vec3 p=normalize(position); vec3 t1=normalize(cross(p,abs(p.y)<.99?vec3(0,1,0):vec3(1,0,0))), t2=cross(p,t1); float e=.012;
      vec3 a=f(p), b=f(p+t1*e), c=f(p+t2*e); vec3 n=normalize(cross(b-a,c-a)); if(dot(n,p)<0.) n=-n;
      vec4 w=modelMatrix*vec4(a,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vS=normalize(mat3(modelMatrix)*p); vP=p; vD=disp(p); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const orbFS = `in vec3 vW,vN,vP,vS; in float vD; uniform vec3 uCam; uniform float uT,uAmp,uWarn,uOn;
    void main(){ vec3 n=normalize(vN), v=normalize(uCam-vW); float fr=1.-max(dot(normalize(vS),v),0.); float fr2=fr*fr, fr4=fr2*fr2; float fd=clamp((1.-max(dot(n,v),0.))-fr,0.,1.);
      vec3 tint=mix(vec3(1.,.93,.84),vec3(1.,.30,.12),uWarn);
      vec3 c=vec3(.003,.003,.0045);
      vec3 L=normalize(vec3(-.5,.7,.6)); float sp=max(dot(reflect(-L,n),v),0.); sp*=sp; sp*=sp; sp*=sp; sp*=sp;
      c+=tint*fr4*fr*(1.4+uAmp*2.6)+tint*fd*fd*(.25+uAmp*1.2);
      float ln=sin(vP.y*48.+vD*70.+uT*1.5); ln=smoothstep(.9,1.,ln); c+=tint*ln*(.025+uAmp*.35)*(.2+fr);
      c+=tint*max(vD,0.)*uAmp*2.5;
      o=vec4(c*uOn,1.); }`;
  const orbMat = ctx.raw(orbVS, orbFS, {
    uT: { value: 0 },
    uAmp: { value: 0 },
    uWarn: { value: 0 },
    uOn: { value: 0 },
    uCam: { value: new Vector3() },
  });
  const orbU = orbMat.uniforms;
  const orb = new Mesh(new IcosahedronGeometry(1, 40), orbMat);
  scene.add(orb);
  // rings
  const ringFS = `in vec2 vU; uniform float uA,uDash,uWarn,uT,uSpin,uFill; void main(){ float a=fract(vU.x+uT*uSpin); float dash=step(.45,fract(a*uDash)); float filled=step(a,uFill);
      vec3 tint=mix(vec3(1.,.93,.84),vec3(1.,.30,.12),uWarn); float m=mix(dash*.55,1.,uWarn*filled); o=vec4(tint*m*uA*(1.+uWarn*1.5),1.); }`;
  const ringDefs: [number, number, number][] = [
    [1.42, 90, 0.02],
    [1.62, 180, -0.012],
    [1.9, 48, 0.006],
  ];
  const rings = ringDefs.map(([r, d, s], i) => {
    const mat = ctx.raw(
      `in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      ringFS,
      { uA: { value: 0 }, uDash: { value: d }, uWarn: { value: 0 }, uT: { value: 0 }, uSpin: { value: s }, uFill: { value: 1 } },
      { transparent: true, blending: AdditiveBlending, depthWrite: false },
    );
    const m = new Mesh(new TorusGeometry(r, 0.0055, 6, 320), mat);
    m.rotation.x = Math.PI / 2 + (i - 1) * 0.32;
    m.rotation.y = (i - 1) * 0.25;
    scene.add(m);
    // the ring is a hairline: give the raycaster a thicker tube to find
    const hit = proxy(new TorusGeometry(r, 0.07, 6, 96));
    m.add(hit);
    return { m, u: mat.uniforms, hit, r };
  });
  // halo behind the orb
  const haloMat = ctx.raw(
    VW,
    `in vec2 vU; uniform float uA,uWarn; void main(){ vec2 p=vU-.5; float d=length(p); float g=exp(-d*d*28.)*.6+exp(-d*7.)*.15; vec3 tint=mix(vec3(.6,.62,.7),vec3(1.,.3,.12),uWarn); o=vec4(tint*g*uA*.06,1.); }`,
    { uA: { value: 0 }, uWarn: { value: 0 } },
    { transparent: true, blending: AdditiveBlending, depthWrite: false },
  );
  const halo = new Mesh(new PlaneGeometry(9, 9), haloMat);
  halo.position.z = -1.2;
  scene.add(halo);
  // dust shell
  const NP = 520,
    sh = points(ctx, NP, 0.035),
    rng = mulberry(9),
    base: [number, number, number, number][] = [];
  for (let i = 0; i < NP; i++) {
    const th = rng() * Math.PI * 2,
      ph = Math.acos(rng() * 2 - 1),
      r = 1.9 + rng() * 1.8;
    base.push([th, ph, r, rng()]);
    sh.s[i] = 0.4 + rng() * 0.8;
  }
  scene.add(sh.obj);
  const voice = (x: number) => clamp((0.55 + 0.45 * Math.sin(x * 11) * Math.sin(x * 4.7 + 1.3)) * (0.65 + 0.35 * Math.sin(x * 2.1)));
  const pos = new Vector3(),
    look = new Vector3(),
    aim = new Vector3(),
    ORIGIN = new Vector3();
  const USER = demo.user,
    VES = demo.agent;
  /* ---- Explore mode: the orb and its three rings ---- */
  let hl: string | null = null;
  const spots = vesper.hotspots;
  const RING_IDS = ["guardian", "planner", "tools"] as const;
  const targets: ExploreTarget[] = [
    { id: "orb", hit: orb, anchor: (out) => out.set(1.05, 0.55, 0), info: () => ({ ...spots.orb }) },
    ...RING_IDS.map(
      (id, i): ExploreTarget => ({
        id,
        hit: rings[i].hit,
        anchor: (out) => rings[i].m.localToWorld(out.set(rings[i].r * 0.72, rings[i].r * 0.72, 0)),
        info: () => ({ ...spots[id] }),
      }),
    ),
  ];
  const beats = BEATS.vesper;
  const kAt = (beat: number, bt: number, b: number, a: number, c: number, e: (x: number) => number) =>
    beat > b ? 1 : beat < b ? 0 : e(clamp((bt - a) / (c - a)));
  /** What the orb is driven towards at one moment: [speaking amp, listening, Guardian warning]. */
  function drive(beat: number, bt: number, at: number): [number, number, number] {
    let target = 0.05 + 0.03 * Math.sin(at * 1.3),
      lis = 0;
    if (beat === 1) {
      if (bt > 0.2 && bt < 2.3) lis = voice(at * 1.3);
      if (bt > 2.7 && bt < 5.6) target = 0.25 + 0.75 * voice(at);
    }
    if (beat === 2) target = 0.08;
    return [target, lis, kAt(beat, bt, 2, 0.1, 0.9, out3) * (1 - kAt(beat, bt, 3, 0, 1.2, lin))];
  }
  /*
   * Legacy eased amp, listen and warn towards drive() once per frame
   * (x += (target - x) * min(1, dt * rate), rates 10, 10 and 6). Integrated
   * state can't rewind, so this replays that exact filter at 60 Hz over the
   * last 1.5 s of the scene's own timeline: a pure function of (beat, bt, at).
   * After 90 steps the forgotten start weighs under 1e-4.
   */
  /* ---- the "Talk to Vesper" demo: eased towards what the demo's DOM reports ---- */
  const live = { amp: 0, listen: 0, warn: 0 };
  const under = new Vector3(0, -1.5, 0);
  const STEP = 1 / 60,
    STEPS = 90;
  const smooth = { amp: 0, listen: 0, warn: 0 };
  function smoothed(beat: number, bt: number, at: number): typeof smooth {
    let b = beat,
      x = bt - STEPS * STEP;
    while (x < 0 && b > 0) {
      b--;
      x += beats[b].dur + beats[b].hold;
    }
    for (let n = 0; n <= STEPS; n++) {
      const [target, lis, w] = drive(b, x, at - (STEPS - n) * STEP);
      if (n === 0) {
        smooth.amp = target;
        smooth.listen = lis;
        smooth.warn = w;
      } else {
        smooth.amp += (target - smooth.amp) * Math.min(1, STEP * 10);
        smooth.listen += (lis - smooth.listen) * Math.min(1, STEP * 10);
        smooth.warn += (w - smooth.warn) * Math.min(1, STEP * 6);
      }
      x += STEP;
      if (b < beats.length - 1 && x >= beats[b].dur + beats[b].hold) {
        x -= beats[b].dur + beats[b].hold;
        b++;
      }
    }
    return smooth;
  }
  return {
    key: "vesper",
    exp: 1.05,
    bloom: 0.38,
    beats,
    notes: notes.vesper,
    // beats 0-3 are Vesper's, the last is Friday's; each pill sits in the left column under that beat's text
    pill: [
      { slug: vesper.slug, x: 144, y: 600, delay: 2.3 },
      { slug: vesper.slug, x: 144, y: 600, delay: 1.0 },
      { slug: vesper.slug, x: 144, y: 700, delay: 2.2 },
      { slug: vesper.slug, x: 144, y: 800, delay: 1.8 },
      { slug: friday.slug, x: 144, y: 800, delay: 2.6 },
    ],
    demo: {
      id: "vesper",
      // on the last beat (the orb is free once Friday's text is in), and in Explore mode
      shown: (beat, bt, exploring) => exploring || (beat === beats.length - 1 && bt >= 2.6),
      dock() {
        // bottom-centre of the dock: under the orb, above the deck's chrome; it grows upwards
        const [x] = ctx.project(cam, under);
        return [clamp(x, 360, 1560), 1030];
      },
    },
    explore: {
      cam,
      pivot: (out) => out.set(0, 0, 0),
      limits: () => ({ minDist: 3.4, maxDist: 14, minPolar: 0.3, maxPolar: 2.85 }),
      targets: () => targets.filter((t, i) => (i === 0 ? orbU.uOn.value > 0.5 : rings[i - 1].u.uA.value > 0.2)),
      highlight(id) {
        hl = id;
      },
      syncCamera() {
        orbU.uCam.value.copy(cam.position);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(30);
      const t = S.at; // ambient: voice, orb and ring spin, shards, sway
      const on = S.k(0, 0, 1.6, out3);
      // who is speaking: the scripted exchange, or the demo when someone is talking to Vesper
      const sm = smoothed(S.beat, S.bt, t);
      const ek = Math.min(1, S.dt * 10);
      live.amp += ((vesperLive.speaking ? 0.25 + 0.75 * voice(t) : 0) - live.amp) * ek;
      live.listen += ((vesperLive.listening ? voice(t * 1.3) : 0) - live.listen) * ek;
      live.warn += ((vesperLive.guardian ? 1 : 0) - live.warn) * Math.min(1, S.dt * 6);
      const amp = Math.max(sm.amp, live.amp),
        listen = Math.max(sm.listen, live.listen),
        warn = Math.max(sm.warn, live.warn);
      orbU.uT.value = t;
      orbU.uAmp.value = amp;
      orbU.uWarn.value = warn;
      orbU.uOn.value = on * (hl === "orb" ? 1.3 : 1);
      orb.scale.setScalar(0.82 + 0.18 * on + amp * 0.03);
      orb.rotation.y = t * 0.08;
      rings.forEach(({ m, u }, i) => {
        u.uT.value = t;
        u.uA.value = S.k(0, 0.4 + i * 0.25, 1.8 + i * 0.25, out3) * (0.45 + listen * 0.9) * (hl === RING_IDS[i] ? 2.2 : 1);
        u.uWarn.value = i === 0 ? warn : warn * 0.35;
        u.uFill.value = i === 0 ? (S.beat === 2 ? clamp(S.bt / 3) : 1) : 1;
        m.rotation.z = t * (0.05 + i * 0.03) * (i % 2 ? -1 : 1);
        m.scale.setScalar(1 + listen * 0.04 * (i + 1));
      });
      haloMat.uniforms.uA.value = on * (1 + amp * 1.5);
      haloMat.uniforms.uWarn.value = warn;
      halo.quaternion.copy(cam.quaternion);
      for (let i = 0; i < NP; i++) {
        const [th, ph, r, sd] = base[i];
        const a = th + t * (0.04 + sd * 0.05),
          rr = r * (1 + amp * 0.12 * Math.sin(t * 3 + sd * 20));
        sh.pos[i * 3] = rr * Math.sin(ph) * Math.cos(a);
        sh.pos[i * 3 + 1] = rr * Math.cos(ph) * 0.7;
        sh.pos[i * 3 + 2] = rr * Math.sin(ph) * Math.sin(a);
        sh.a[i] = on * (0.15 + 0.35 * sd) * (1 + amp);
        sh.r[i] = warn * (sd > 0.6 ? 1 : 0);
      }
      sh.dirty();
      sh.scale(cam);
      // camera: the orb sits right of centre; the stack beats drift a little further out
      const back = S.k(3, 0, 2.2, io3);
      pos.set(Math.sin(t * 0.1) * 0.35 + S.mouse.x * 0.35, 0.15 + S.mouse.y * 0.15, 8.6 + back * 0.6);
      look.set(0, -0.55, 0);
      cam.position.copy(pos);
      aimOffset(cam, pos, look, -0.3, aim);
      cam.lookAt(aim);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      // only after the camera is positioned, or the first frame draws the orb as a flat white disc
      orbU.uCam.value.copy(cam.position);
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const t = S.at,
        X = 140,
        MW = 640;
      const c0 = S.k(0, 0.6, 2.3, lin) * (1 - S.k(1, 0, 0.6, lin));
      const o = ctx.project(cam, ORIGIN);
      scrim(g, "left", 0.55);
      eyebrow(g, vesper.eyebrow, X, 330, c0);
      words(g, vesper.title, X, 470, { family: FONT.serif, size: 176, ls: -3 }, c0);
      words(g, vesper.oneLiner, X + 6, 546, { size: 34, weight: 300, color: DIM, stagger: 0.5 }, c0);
      // the exchange
      const c1 = S.k(1, 0, 0.6, lin) * (1 - S.k(3, 0, 0.6, lin));
      if (c1 > 0) {
        const cy = 900;
        const u = clamp((S.beat > 1 ? 99 : S.bt - 0.2) / 2.0),
          v = clamp((S.beat > 1 ? 99 : S.bt - 2.7) / 2.8);
        const ut = USER.slice(0, Math.round(USER.length * u)),
          vt = VES.slice(0, Math.round(VES.length * v));
        if (ut) demoTag(g, ui.demoLabel, o[0], cy - 158, c1, "center");
        g.globalAlpha = c1;
        g.textAlign = "center";
        font(g, { family: FONT.mono, size: 14, weight: 500, ls: 2.5 });
        g.fillStyle = FAINT;
        if (ut) g.fillText(demo.userLabel, o[0], cy - 118);
        font(g, { size: 30, weight: 300 });
        g.fillStyle = DIM;
        if (ut) g.fillText(ut, o[0], cy - 80);
        font(g, { family: FONT.mono, size: 14, weight: 500, ls: 2.5 });
        g.fillStyle = smooth.warn > 0.5 ? "#ff6a50" : FAINT;
        if (vt) g.fillText(demo.agentLabel, o[0], cy - 22);
        font(g, { family: FONT.serif, italic: true, size: 40 });
        g.fillStyle = BONE;
        if (vt) g.fillText(vt, o[0], cy + 22);
        g.textAlign = "left";
        g.globalAlpha = 1;
      }
      // guardian
      const c2 = S.k(2, 0.2, 1.4, lin) * (1 - S.k(3, 0, 0.6, lin));
      if (c2 > 0) {
        font(g, { family: FONT.mono, size: 14, weight: 500, ls: 2 });
        const txt = demo.guardian;
        const w = g.measureText(txt).width;
        const x = o[0] - w / 2 - 34,
          y = o[1] - 330;
        g.globalAlpha = c2;
        g.fillStyle = "rgba(40,10,6,.78)";
        rrect(g, x, y, w + 56, 40, 20);
        g.fill();
        g.strokeStyle = "rgba(255,90,60,.6)";
        g.lineWidth = 1.2;
        g.stroke();
        g.fillStyle = Math.sin(t * 6) > 0 ? RED : "rgba(255,74,46,.35)";
        g.beginPath();
        g.arc(x + 22, y + 20, 5, 0, 7);
        g.fill();
        g.fillStyle = "#ffd9d0";
        g.fillText(txt, x + 38, y + 25);
        g.globalAlpha = 1;
      }
      words(g, copy.guardianLines[0], X, 400, { family: FONT.serif, size: 76, ls: -1 }, c2);
      words(g, copy.guardianLines[1], X, 476, { family: FONT.serif, size: 76, ls: -1 }, S.k(2, 0.4, 1.6, lin) * (1 - S.k(3, 0, 0.6, lin)));
      para(g, vesper.facts[0], X + 4, 560, 600, { size: 26, weight: 300, color: DIM }, S.k(2, 0.8, 2.2, lin) * (1 - S.k(3, 0, 0.6, lin)));
      // stack
      const c3 = S.k(3, 0.3, 1.8, lin) * (1 - S.k(4, 0, 0.6, lin));
      eyebrow(g, copy.stackEyebrow, X, 250, c3);
      stack(g, copy.stack, X, 340, c3);
      // friday
      const c4 = S.k(4, 0.2, 1.6, lin);
      eyebrow(g, friday.eyebrow, X, 330, c4);
      words(g, friday.title, X, 450, { family: FONT.serif, size: 140, ls: -2 }, c4);
      para(g, `${friday.oneLiner} ${friday.facts[0]}`, X + 4, 530, MW, { size: 27, weight: 300, color: DIM }, S.k(4, 0.6, 2.0, lin));
      words(g, friday.facts[1], X + 4, 760, { family: FONT.serif, italic: true, size: 34, stagger: 0.4 }, S.k(4, 1.4, 2.6, lin));
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
