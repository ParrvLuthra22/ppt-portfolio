import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  Vector4,
} from "three";
import { drishti, notes, scenes, ui } from "@/content";
import { clamp, fract, io3, lerp, lin, mulberry, out3 } from "@/engine/math";
import { DIM, FAINT, FONT, RED, demoTag, font, para, scrim, stack, words } from "@/engine/text";
import type { ExploreTarget, SceneFactory } from "@/engine/types";

/* SCENE 2: Drishti, a wall of CCTV feeds that understands what it sees. Unchanged from legacy. */

interface Person {
  x: number;
  y: number;
  vx: number;
  vy: number;
  on: boolean;
  id: number;
  cf: string;
}

export const createDrishti: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.drishti;
  const demo = copy.demo;
  const scene = new Scene();
  scene.background = new Color(0x020203);
  const cam = new PerspectiveCamera(35, 1, 0.05, 80);
  const COLS = 5,
    ROWS = 3,
    MW = 1.6,
    MH = 0.9,
    RAD = 8,
    STEP = 0.215,
    FOC = 1 * COLS + 3,
    A = MW / MH;
  const wall = new Group(),
    mirror = new Group();
  mirror.scale.y = -1;
  scene.add(wall, mirror);
  const feedVS = `in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const feedFS = `in vec2 vU; uniform float uT,uSeed,uDim,uBox,uOn,uFA,uNight; uniform vec3 uP[12]; uniform vec4 uFB;
  const float A=${A.toFixed(5)};
  float cbox(vec2 q,vec2 c,vec2 hs,float w,float px,float full){ vec2 a=abs(q-c); vec2 d=a-hs; float dd=max(d.x,d.y); float line=smoothstep(w+px,w*.3,abs(dd)); float m=max(full,step(hs.x*.55,a.x)*step(hs.y*.55,a.y)); return line*m; }
  void main(){ vec2 u=vU; vec2 q=vec2(u.x*A,u.y); float px=max(fwidth(q.y),1e-5); float sd=uSeed;
    float tile=.06+.04*h12(vec2(sd,1.)); vec2 gq=q/tile; vec2 gf=abs(fract(gq+vec2(h12(vec2(sd,2.)),0.))-.5); float grid=smoothstep(.5-px/tile*1.5,.5,max(gf.x,gf.y));
    float n=fbm(q*5.+sd*13.);
    vec3 c=vec3(.075+.06*n)*(1.-.30*grid);
    for(int i=0;i<3;i++){ vec2 lp=vec2(h12(vec2(sd,float(i)*3.+5.))*A,h12(vec2(sd*1.7,float(i)+9.))); vec2 dl=q-lp; c+=vec3(.13)*exp(-dot(dl,dl)*(6.+uNight*10.)); }
    c*=mix(1.,.55,uNight);
    float curb=abs(q.y-(.18+.6*h12(vec2(sd,77.))))-.015; c=mix(c,c*1.5,smoothstep(px,-px,curb)*.6);
    for(int i=0;i<4;i++){ vec2 bp=vec2(h12(vec2(sd,float(i)+20.))*A,h12(vec2(sd,float(i)+30.))); vec2 bs=vec2(.05+.07*h12(vec2(sd,float(i)+40.)),.025+.03*h12(vec2(sd,float(i)+50.)));
      vec2 dd=abs(q-bp)-bs; float r=max(dd.x,dd.y); c*=1.-.45*smoothstep(.03,.0,max(abs(q.x-bp.x+.012)-bs.x,abs(q.y-bp.y+.018)-bs.y)); c=mix(c,vec3(.07)+.05*vn(q*90.),smoothstep(px,-px,r)); }
    for(int i=0;i<12;i++){ vec3 P=uP[i]; if(P.z<-.5) continue; vec2 p=vec2(P.x*A,P.y);
      vec2 sv=q-p-vec2(.018,-.026); c*=1.-.55*exp(-dot(sv,sv)*1500.);
      float body=length((q-p)*vec2(1.,1.3))-.019; c=mix(c,vec3(.035+.09*h12(vec2(float(i),sd))),smoothstep(px,-px,body));
      float head=length(q-p-vec2(.0,.004))-.0095; c=mix(c,vec3(.26),smoothstep(px,-px,head)); }
    float l=dot(c,vec3(.3,.59,.11)); c=vec3(l)*vec3(.84,1.,.95);
    vec3 bc=vec3(.62,.93,1.)*2.4;
    for(int i=0;i<12;i++){ vec3 P=uP[i]; if(P.z<-.5) continue; vec2 p=vec2(P.x*A,P.y); float fade=smoothstep(.0,.05,min(P.x,1.-P.x))*smoothstep(.0,.07,min(P.y,1.-P.y));
      float b=cbox(q,p+vec2(0.,.004),vec2(.032,.040),.0012,px,0.); vec3 col=P.z>.5?vec3(1.,.24,.12)*3.:bc; c=mix(c,col,b*uBox*fade*.9); }
    if(uFA>0.){ float b=cbox(q,uFB.xy,uFB.zw,.0016,px,1.); vec2 a=abs(q-uFB.xy)-uFB.zw; float inside=step(max(a.x,a.y),0.); c=mix(c,c*vec3(1.6,.55,.45),inside*uFA*.5); c=mix(c,vec3(1.,.22,.10)*3.2,b*uFA); }
    c*=.93+.07*sin(u.y*820.+uT*3.);
    c+=(h12(u*vec2(1200.,700.)+floor(uT*24.)*31.7)-.5)*.025;
    float rb=(fract(u.y+uT*.045+sd)-.5)*26.; c*=1.+.07*exp(-rb*rb);
    float vg=smoothstep(1.05,.3,length((u-.5)*vec2(1.15,1.35))); c*=.5+.5*vg;
    c*=uOn*uDim; o=vec4(c*.95,1.); }`;
  const rng = mulberry(7);
  const bezelM = ctx.track(new MeshBasicMaterial({ color: 0x0a0b0d }));
  const bezelG = ctx.track(new BoxGeometry(MW + 0.06, MH + 0.06, 0.07)),
    scrG = ctx.track(new PlaneGeometry(MW, MH));
  const makeUniforms = (i: number) => ({
    uT: { value: 0 },
    uSeed: { value: i * 3.17 + 1.3 },
    uDim: { value: 1 },
    uBox: { value: 0 },
    uOn: { value: 0 },
    uFA: { value: 0 },
    uNight: { value: rng() < 0.3 ? 1 : 0 },
    uP: { value: Array.from({ length: 12 }, () => new Vector3(0, 0, -1)) },
    uFB: { value: new Vector4() },
  });
  type FeedUniforms = ReturnType<typeof makeUniforms>;
  const mons: { grp: Group; scr: Mesh; u: FeedUniforms; a: number; people: Person[]; delay: number }[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c,
        a = (c - 2) * STEP;
      const u = makeUniforms(i);
      const mat = ctx.raw(feedVS, feedFS, u),
        matM = ctx.raw(feedVS, feedFS, { ...u, uDim: { value: 0.22 } }, { side: DoubleSide });
      const grp = new Group();
      grp.position.set(RAD * Math.sin(a), 0.56 + r * 1.0, RAD * (1 - Math.cos(a)));
      grp.rotation.y = -a;
      const scr = new Mesh(scrG, mat);
      scr.position.z = 0.001;
      const bz = new Mesh(bezelG, bezelM);
      bz.position.z = -0.036;
      grp.add(scr, bz);
      wall.add(grp);
      const gm = grp.clone(false);
      gm.add(new Mesh(scrG, matM));
      mirror.add(gm);
      const n = i === FOC ? 9 : 4 + Math.floor(rng() * 8);
      const people: Person[] = Array.from({ length: 12 }, (_, k) => ({
        x: rng(),
        y: 0.08 + rng() * 0.84,
        vx: (rng() - 0.5) * 0.045,
        vy: (rng() - 0.5) * 0.03,
        on: k < n,
        id: 10 + Math.floor(rng() * 89),
        cf: (0.86 + rng() * 0.13).toFixed(2),
      }));
      mons.push({ grp, scr, u, a, people, delay: 0.15 + rng() * 1.1 + Math.abs(c - 2) * 0.12 });
    }
  // the two people who will fight, on the focus feed
  const fp = mons[FOC].people;
  const [f0, f1] = demo.fighters;
  Object.assign(fp[0], { x: 0.22, y: 0.32, vx: 0, vy: 0, id: f0.id, cf: f0.confidence });
  Object.assign(fp[1], { x: 0.84, y: 0.7, vx: 0, vy: 0, id: f1.id, cf: f1.confidence });
  // back wall glow and floor
  const glowMat = ctx.raw(
    `in vec3 position; in vec2 uv; uniform mat4 modelViewMatrix,projectionMatrix; out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `in vec2 vU; uniform float uA; void main(){ vec2 p=(vU-vec2(.5,.45))*vec2(1.6,1.); float g=exp(-dot(p,p)*5.); o=vec4(vec3(.05,.07,.075)*g*uA,1.); }`,
    { uA: { value: 0 } },
    { blending: AdditiveBlending, depthWrite: false, transparent: true },
  );
  const glow = new Mesh(new PlaneGeometry(14, 6), glowMat);
  glow.position.set(0, 1.6, -0.4);
  scene.add(glow);
  const floor = new Mesh(
    new PlaneGeometry(40, 40),
    ctx.raw(
      `in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      `in vec3 vW; void main(){ float n=fbm(vW.xz*3.)*.5+vn(vW.xz*40.)*.5; float a=.80+.10*n; o=vec4(vec3(.004)*n,a); }`,
      {},
      { transparent: true, depthWrite: false },
    ),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  wall.updateMatrixWorld(true);
  const F = mons[FOC],
    fNorm = new Vector3(-Math.sin(F.a), 0, Math.cos(F.a)),
    fRight = new Vector3(Math.cos(F.a), 0, Math.sin(F.a));
  const camPos = new Vector3(),
    camLook = new Vector3(),
    wPos = new Vector3(),
    wLook = new Vector3(),
    fPos = new Vector3(),
    fLook = new Vector3();
  const local = new Vector3(),
    MEET = { x: 0.55, y: 0.5 };
  function personAt(m: (typeof mons)[number], k: number, t: number) {
    const p = m.people[k];
    if (!p.on) return null;
    return { x: fract(p.x + p.vx * t), y: fract(p.y + p.vy * t) };
  }
  function feedToWorld(u: number, v: number, out: Vector3) {
    local.set((u - 0.5) * MW, (v - 0.5) * MH, 0.002);
    return out.copy(local).applyMatrix4(F.grp.children[0].matrixWorld);
  }
  /* ---- Explore mode ---- */
  let hl = -1, // highlighted monitor
    push = 0, // 0 = wide on the wall, 1 = pushed into the focus feed
    focusShot = false;
  const WALL_PIVOT = new Vector3(0, 1.56, 0.4);
  const spots = drishti.hotspots;
  /** People the feed is drawing right now (from its uniforms), as the HUD counts them. */
  function live(i: number): number[] {
    const P = mons[i].u.uP.value,
      ids: number[] = [];
    for (let k = 0; k < 12; k++) {
      const p = P[k];
      if (p.z < -0.5 || Math.min(p.x, 1 - p.x) < 0.03 || p.y < 0.04 || p.y > 0.9) continue;
      ids.push(mons[i].people[k].id);
    }
    return ids.sort((a, b) => a - b);
  }
  /** Camera numbers for the other monitors, skipping the focus feed's. */
  const camNumber = (i: number) => {
    const k = i < FOC ? i + 1 : i;
    return k >= demo.focusCamera ? k + 1 : k;
  };
  const targets: ExploreTarget[] = mons.map((m, i) => ({
    id: i === FOC ? "focus" : `cam-${i}`,
    hit: m.scr,
    anchor: (out) => m.grp.localToWorld(out.set(MW / 2 + 0.05, 0, 0)), // right edge: the card sits beside the screen
    info() {
      const ids = live(i),
        line = demo.liveLine(ids.length, ids);
      return i === FOC
        ? { title: demo.camera, body: `${line}\n\n${spots.focus.body}`, demo: true }
        : { title: demo.monitorTitle(camNumber(i)), body: `${line}\n\n${spots.monitor.body}`, demo: true };
    },
  }));
  const headline = copy.headlineStat;
  const headlineNum = parseFloat(headline.value);
  const headlineDecimals = (headline.value.split(".")[1] ?? "").replace(/\D/g, "").length;
  const headlineSuffix = headline.value.replace(/[\d.]/g, "");

  return {
    key: "drishti",
    exp: 1.0,
    bloom: 0.5,
    beats: [
      { dur: 2.6, hold: 2.4 },
      { dur: 2.6, hold: 2.8 },
      { dur: 2.4, hold: 3.6 },
      { dur: 1.8, hold: 5 },
    ],
    notes: notes.drishti,
    // under the stats stack (4 rows from y 400)
    pill: { slug: drishti.slug, x: 1332, y: 805, delay: 1.8 },
    explore: {
      cam,
      pivot(out) {
        focusShot = push > 0.5;
        return focusShot ? F.grp.getWorldPosition(out) : out.copy(WALL_PIVOT);
      },
      limits: () =>
        focusShot
          ? { minDist: 1.1, maxDist: 6, minPolar: 1.15, maxPolar: 1.85, minAzimuth: -F.a - 0.75, maxAzimuth: -F.a + 0.75, floorY: 0.3 }
          : { minDist: 2.4, maxDist: 10.5, minPolar: 1.1, maxPolar: 1.72, minAzimuth: -0.65, maxAzimuth: 0.65, floorY: 0.3 },
      targets: () => targets.filter((_, i) => mons[i].u.uOn.value > 0.5),
      highlight(id) {
        hl = id === null ? -1 : targets.findIndex((t) => t.id === id);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(35);
      const t = S.at, // ambient: people, scuffle wobble, blink, sway
        st = S.t; // shot: monitors switching on, glow fade-in
      for (let i = 0; i < mons.length; i++) {
        const m = mons[i];
        const on = clamp((st - m.delay) / 0.35);
        m.u.uOn.value = on * (0.75 + 0.25 * Math.min(1, (st - m.delay) * 3)) * (1 + 0.15 * Math.sin(st * 40 + i) * (1 - on));
        if (i === hl) m.u.uOn.value *= 1.4;
        m.u.uT.value = t;
        m.u.uBox.value = i === FOC ? S.k(1, 0.9, 1.8, lin) : S.k(0, 1.6, 2.6, lin) * 0.75 * (1 - S.k(1, 0, 1.4, lin));
        for (let k = 0; k < 12; k++) {
          const p = personAt(m, k, t),
            P = m.u.uP.value[k];
          if (p) P.set(p.x, p.y, 0);
          else P.set(0, 0, -1);
        }
      }
      // the scuffle
      const ap = S.k(2, 0, 1.5, io3),
        jit = S.k(2, 1.2, 1.6, lin),
        al = S.k(2, 1.4, 1.75, lin);
      const P = F.u.uP.value,
        wob = t * 0.5;
      const a0 = { x: 0.22 + 0.04 * Math.sin(wob), y: 0.32 + 0.03 * Math.sin(wob * 0.7) },
        a1 = { x: 0.84 - 0.03 * Math.sin(wob * 0.8), y: 0.7 - 0.03 * Math.cos(wob * 0.6) };
      const j = 0.01 * jit;
      P[0].set(lerp(a0.x, MEET.x - 0.026, ap) + j * Math.sin(t * 15.3), lerp(a0.y, MEET.y, ap) + j * Math.cos(t * 12.1), al > 0 ? 1 : 0);
      P[1].set(lerp(a1.x, MEET.x + 0.026, ap) + j * Math.sin(t * 13.7 + 1), lerp(a1.y, MEET.y + 0.012, ap) + j * Math.cos(t * 16.9), al > 0 ? 1 : 0);
      F.u.uFA.value = al * (S.beat === 2 && S.bt < 2.6 ? 0.65 + 0.35 * Math.sign(Math.sin(t * 14)) : 1);
      F.u.uFB.value.set(MEET.x * A, MEET.y + 0.012, 0.095, 0.072);
      glowMat.uniforms.uA.value = clamp(st / 1.5);
      // camera: wide wall -> push into the focus feed; feed sits left, text column on the right
      const mx = S.mouse.x,
        my = S.mouse.y;
      wPos.set(0.35 + mx * 0.35 + Math.sin(t * 0.12) * 0.15, 1.45 + my * 0.12, 9.4 - S.k(0, 0, 2.6, out3) * 0.5);
      wLook.set(0.15 + mx * 0.2, 1.45, 0);
      const dist = lerp(2.55, 2.85, S.k(3, 0, 1.8, io3)),
        halfW = Math.tan((cam.fov * Math.PI) / 360) * dist * cam.aspect;
      const center = F.grp.position;
      fLook.copy(center).addScaledVector(fRight, 0.29 * halfW);
      fPos.copy(fLook).addScaledVector(fNorm, dist);
      fPos.x += mx * 0.06;
      fPos.y += my * 0.04;
      const pk = S.k(1, 0, 2.6, io3);
      push = pk;
      for (let i = 0; i < mons.length; i++) if (i !== FOC) mons[i].u.uDim.value = lerp(1, 0.14, pk);
      camPos.lerpVectors(wPos, fPos, pk);
      camLook.lerpVectors(wLook, fLook, pk);
      cam.position.copy(camPos);
      cam.lookAt(camLook);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const t = S.at,
        inFeed = S.k(1, 1.4, 2.4, lin);
      // beat 0: title over the floor
      const t0 = S.k(0, 0.6, 2.2, lin) * (1 - S.k(1, 0, 0.8, lin));
      scrim(g, "bottom", t0);
      words(g, drishti.title, 140, 880, { family: FONT.serif, size: 150, ls: -1 }, t0);
      words(g, drishti.oneLiner, 146, 952, { size: 32, weight: 300, color: DIM, stagger: 0.5 }, t0);
      if (inFeed > 0) {
        // HUD on the focused feed
        const fc = (v: [number, number]) => ctx.project(cam, feedToWorld(v[0], v[1], wPos));
        const tl = fc([0.02, 0.965]),
          tr = fc([0.98, 0.965]);
        font(g, { family: FONT.mono, size: 13, weight: 500 });
        g.globalAlpha = inFeed;
        g.fillStyle = "rgba(205,240,255,.85)";
        g.fillText(demo.camera, tl[0], tl[1] + 14);
        const camW = g.measureText(demo.camera).width;
        const d = new Date();
        const ts = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}  ${d.toTimeString().slice(0, 8)}`;
        g.textAlign = "right";
        g.fillText(ts, tr[0], tr[1] + 14);
        g.textAlign = "left";
        if (Math.sin(t * 5) > 0) {
          g.fillStyle = RED;
          g.beginPath();
          g.arc(tr[0] - g.measureText(ts).width - 14, tr[1] + 9, 4, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
        // the feed's people, tracks and alert are illustrative
        demoTag(g, ui.demoLabel, tl[0] + camW + 14, tl[1] + 14, inFeed, "left", "rgba(205,240,255,.7)");
        // ID tags
        const P = F.u.uP.value,
          bx = F.u.uBox.value;
        font(g, { family: FONT.mono, size: 11, weight: 500 });
        g.globalAlpha = inFeed;
        for (let k = 0; k < 12; k++) {
          const p = P[k];
          if (p.z < -0.5 || (p.z > 0.5 && F.u.uFA.value > 0.05)) continue;
          const fade = clamp(Math.min(p.x, 1 - p.x) / 0.05) * clamp(Math.min(p.y, 0.86 - p.y) / 0.05);
          const a = bx * fade * inFeed;
          if (a <= 0.02) continue;
          const s = ctx.project(cam, feedToWorld(p.x - 0.032 / A, p.y + 0.004 + 0.04, wPos));
          const id = F.people[k].id,
            txt = `${demo.trackPrefix} ${String(id).padStart(2, "0")}  ${F.people[k].cf}`;
          const w = g.measureText(txt).width;
          g.globalAlpha = a * 0.92;
          g.fillStyle = p.z > 0.5 ? "rgba(255,74,46,.92)" : "rgba(10,22,26,.75)";
          g.fillRect(s[0] - 1, s[1] - 15, w + 8, 14);
          g.fillStyle = p.z > 0.5 ? "#fff" : "rgba(205,240,255,.95)";
          g.fillText(txt, s[0] + 3, s[1] - 4);
        }
        const fa = F.u.uFA.value;
        if (fa > 0) {
          const s = ctx.project(cam, feedToWorld(MEET.x - 0.095 / A, MEET.y + 0.012 + 0.072, wPos));
          font(g, { family: FONT.mono, size: 13, weight: 500 });
          const txt = demo.detection;
          const w = g.measureText(txt).width;
          g.globalAlpha = fa;
          g.fillStyle = RED;
          g.fillRect(s[0] - 1, s[1] - 20, w + 12, 19);
          g.fillStyle = "#fff";
          g.fillText(txt, s[0] + 5, s[1] - 6);
          const b = ctx.project(cam, feedToWorld(0.5, 0.035, wPos));
          const msg = demo.alert;
          const mw = g.measureText(msg).width;
          g.fillStyle = "rgba(255,74,46,.9)";
          g.fillRect(b[0] - mw / 2 - 12, b[1] - 24, mw + 24, 24);
          g.fillStyle = "#fff";
          g.fillText(msg, b[0] - mw / 2, b[1] - 7);
        }
        g.globalAlpha = 1;
      }
      // right column
      const X = 1330,
        MAXW = 500;
      const c1 = S.k(1, 1.2, 2.6, lin) * (1 - S.k(2, 0, 0.6, lin));
      const c2 = S.k(2, 0.4, 2.0, lin) * (1 - S.k(3, 0, 0.6, lin));
      const c3 = S.k(3, 0.3, 1.8, lin);
      const head = Math.max(c1, c2, c3);
      scrim(g, "right", inFeed);
      words(g, drishti.title, X, 300, { family: FONT.serif, size: 84, ls: -1 }, head);
      para(g, drishti.facts[0], X, 380, MAXW, { size: 25, weight: 300, color: DIM }, c1);
      para(g, drishti.facts[1], X, 380, MAXW, { size: 25, weight: 300, color: DIM }, c2);
      const num = (headlineNum * out3(S.k(2, 1.0, 2.4, lin))).toFixed(headlineDecimals) + headlineSuffix;
      words(g, num, X, 640, { family: FONT.serif, size: 120, ls: -2, rise: 0 }, c2);
      words(g, headline.label, X + 4, 690, { size: 22, color: FAINT }, c2);
      stack(g, copy.rows, X, 400, c3);
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
