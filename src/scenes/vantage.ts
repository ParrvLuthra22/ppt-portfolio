import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
} from "three";
import { vantageLive } from "@/demos/vantage/state";
import { FAIL_AFTER, type Span, type Trace } from "@/demos/vantage/trace";
import { notes, scenes, ui, vantage } from "@/content";
import { aimOffset, dust, mirrorOf, VW } from "@/engine/helpers";
import { clamp, io3, lin, out3 } from "@/engine/math";
import { BONE, DIM, FAINT, FONT, demoTag, eyebrow, font, para, rrect, scrim, stack, words } from "@/engine/text";
import type { ExploreTarget, SceneFactory } from "@/engine/types";

/* SCENE: Vantage, an agent run laid out as a landscape of spans. Unchanged from legacy except where noted. */
export const createVantage: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.vantage;
  const demo = copy.demo;
  const scene = new Scene();
  scene.background = new Color(0x030304);
  const cam = new PerspectiveCamera(32, 1, 0.05, 80);
  const SX = 0.62,
    X0 = (-12 * SX) / 2,
    ROWZ = 0.62,
    FLOOR = 0;
  /* The run on screen: the film's, or the demo's replay. Rows a run doesn't have are parked off the timeline. */
  let tr: Trace = demo.trace;
  const NONE: Span = { label: "", s: 99, e: 99.001, k: 0, input: null, output: null };
  const spanAt = (i: number): Span => tr.spans[i] ?? NONE;
  const N = tr.spans.length,
    zOf = (i: number) => (i - (N - 1)) * ROWZ;
  const geo = ctx.track(new BoxGeometry(1, 1, 1));
  geo.translate(0.5, 0.5, 0);
  const aStart = new Float32Array(N),
    aLen = new Float32Array(N),
    aK = new Float32Array(N);

  const vs = `in vec3 position,normal; in mat4 instanceMatrix; in float aStart,aLen,aK; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uHead,uHi;
    out vec3 vN,vL,vW; out float vK,vF,vHi; void main(){ vHi=float(gl_InstanceID)==uHi?1.:0.; float f=clamp((uHead-aStart)/aLen,0.,1.); vec3 p=position; p.x*=f; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vN=normal; vL=position; vK=aK; vF=f; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const fs = `in vec3 vN,vL,vW; in float vK,vF,vHi; uniform float uT,uDim,uFail,uFloor; uniform vec3 uCam;
    void main(){ if(vF<=0.) discard; vec3 n=normalize(vN); vec3 bone=vec3(1.,.93,.84), red=vec3(1.,.27,.11); vec3 tint=mix(bone,red,vK*uFail);
      float ax=abs(vL.x*2.-1.), ay=abs(vL.y*2.-1.), az=abs(vL.z*2.);
      float e=abs(n.x)>.5?max(ay,az):abs(n.y)>.5?max(ax,az):max(ax,ay); float w=fwidth(e)*1.6; float edge=smoothstep(1.-w*2.2,1.-w*.4,e);
      vec3 c=vec3(.004,.0042,.005);
      c+=tint*edge*(.75+.5*vK*uFail*(.6+.4*sin(uT*9.)));
      if(n.y>.5) c+=tint*(.05+.10*vK*uFail);
      float head=1.-smoothstep(0.,.06,1.-vL.x); c+=tint*head*(1.-step(1.,vF))*1.5;
      float d=length(vW-uCam); c*=exp(-max(d-5.,0.)*.08);
      if(uDim<.5) c*=exp(-max(uFloor-vW.y,0.)*5.);
      c*=uDim*(1.+.7*vHi); o=vec4(c,1.); }`;
  const makeMat = (dim: number, m: boolean) =>
    ctx.raw(
      vs,
      fs,
      { uHead: { value: 0 }, uHi: { value: -1 }, uT: { value: 0 }, uDim: { value: dim }, uFail: { value: 0 }, uFloor: { value: FLOOR }, uCam: { value: new Vector3() } },
      m ? { side: DoubleSide, transparent: true, blending: AdditiveBlending, depthWrite: false } : {},
    );
  const mats = [makeMat(1, false), makeMat(0.22, true)];
  const g2 = ctx.track(geo.clone());
  [geo, g2].forEach((g) => {
    g.setAttribute("aStart", new InstancedBufferAttribute(aStart, 1));
    g.setAttribute("aLen", new InstancedBufferAttribute(aLen, 1));
    g.setAttribute("aK", new InstancedBufferAttribute(aK, 1));
  });
  const bars = new InstancedMesh(geo, mats[0], N),
    mbars = new InstancedMesh(g2, mats[1], N);
  const m4 = new Matrix4();
  /** Lay the run out: per-instance start, length and failure, and each bar's span of the timeline. */
  function layout(): void {
    for (let i = 0; i < N; i++) {
      const s = spanAt(i);
      aStart[i] = s.s;
      aLen[i] = s.e - s.s;
      aK[i] = s.k;
      // instance matrix maps local x in [0,1] to [start, end] in world; the shader shortens it to the playhead
      m4.makeScale(SX * (s.e - s.s), 0.16, 0.32).setPosition(X0 + s.s * SX, FLOOR, zOf(i));
      bars.setMatrixAt(i, m4);
      mbars.setMatrixAt(i, m4);
    }
    for (const g of [geo, g2]) for (const k of ["aStart", "aLen", "aK"]) g.getAttribute(k).needsUpdate = true;
    bars.instanceMatrix.needsUpdate = mbars.instanceMatrix.needsUpdate = true;
    bars.boundingSphere = mbars.boundingSphere = null; // raycasts recompute them
  }
  layout();
  function showTrace(next: Trace): void {
    if (next === tr) return;
    tr = next;
    layout();
  }
  bars.frustumCulled = mbars.frustumCulled = false;
  scene.add(bars, mirrorOf(mbars, FLOOR));
  // floor: time ticks every second, faint lanes
  const floorMat = ctx.raw(
    VW,
    `in vec3 vW; in vec2 vU; uniform float uG,uX0,uSX,uHead;
    void main(){ float px=fwidth(vW.x)*1.5; float tx=(vW.x-uX0)/uSX; float tick=smoothstep(px/uSX,0.,abs(fract(tx+.5)-.5)*1.)*step(-.01,tx)*step(tx,12.01);
      float lane=smoothstep(.02,0.,abs(fract(vW.z/.62+.5)-.5)*.62)*.25;
      float near=exp(-length(vW.xz-vec2(0.,-1.8))*.22);
      float hd=exp(-abs(vW.x-(uX0+uHead*uSX))*30.)*step(vW.z,.5)*step(-4.4,vW.z);
      vec3 c=vec3(.6,.57,.53)*(tick*.10+lane*.05)*near*uG + vec3(1.,.95,.88)*hd*.5*uG + vec3(.0025)*vn(vW.xz*30.);
      o=vec4(c,.86); }`,
    { uG: { value: 0 }, uX0: { value: X0 }, uSX: { value: SX }, uHead: { value: 0 } },
    { transparent: true, depthWrite: false },
  );
  const floor = new Mesh(new PlaneGeometry(40, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR - 0.001;
  scene.add(floor);
  // playhead sheet
  const sheetMat = ctx.raw(
    VW,
    `in vec2 vU; uniform float uA; void main(){ float y=vU.y; float a=(1.-y)*(1.-y)*.5+exp(-y*40.)*.8; a*=smoothstep(0.,.08,vU.x)*smoothstep(1.,.92,vU.x); o=vec4(vec3(1.,.95,.88)*a*uA*.55,1.); }`,
    { uA: { value: 0 } },
    { transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide },
  );
  const sheet = new Mesh(new PlaneGeometry(5.2, 0.9), sheetMat);
  sheet.rotation.y = Math.PI / 2;
  sheet.position.set(0, FLOOR + 0.45, zOf(0) + ((N - 1) * ROWZ) / 2);
  scene.add(sheet);
  const dp = dust(ctx, 420, [-9, 9, -0.2, 4, -9, 2], 77, 0.03, 0.35);
  scene.add(dp.obj);
  const pos = new Vector3(),
    look = new Vector3(),
    aim = new Vector3();
  const shots: [number[], number[]][] = [
    [
      [-2.6, 3.0, 6.6],
      [-1.5, 0, -1.8],
    ],
    [
      [-1.4, 1.55, 3.2],
      [0.55, 0, zOf(4)],
    ],
    [
      [0.6, 2.0, 4.4],
      [2.6, 0.1, -1.6],
    ],
    [
      [-1.0, 4.2, 7.6],
      [0.4, 0, -1.9],
    ],
  ];
  const P = shots.map((s) => new Vector3(...s[0])),
    L = shots.map((s) => new Vector3(...s[1]));
  let head = 0;
  const toW = (t: number, y: number, i: number) => new Vector3(X0 + t * SX, y, zOf(i) + 0.17);
  const beats = [
    { dur: 2.6, hold: 2.6 },
    { dur: 3.4, hold: 2.6 },
    { dur: 2.2, hold: 3.4 },
    { dur: 2.0, hold: 4.6 },
  ] as const;
  /* ---- Explore mode: one hotspot per span that has started playing ---- */
  const spots: Readonly<Record<string, { body: string }>> = vantage.hotspots;
  const targets: ExploreTarget[] = tr.spans.map((_, i) => ({
    id: `span-${i}`,
    hit: bars,
    instanceId: i,
    anchor: (out) => out.copy(toW(Math.min(spanAt(i).e, Math.max(head, spanAt(i).s)) + 0.1, 0.1, i)), // just past the bar's end
    info: () => {
      const sp = spanAt(i);
      return { title: sp.label, body: `${demo.durationLine(sp.e - sp.s, sp.k === 1)}\n${spots[sp.label]?.body ?? ""}`, demo: true };
    },
  }));
  /* ---- the trace demo: scrub, inspect a span, replay with the fix ---- */
  let exploreHl = -1,
    sideA = 0;
  const ray = new Raycaster(),
    ndc = new Vector2(),
    frontMid = new Vector3();
  /** The failing call turns red a second in; a run without one never does. */
  const failAt = () => {
    const f = tr.spans.find((s) => s?.k === 1);
    return f ? f.s + FAIL_AFTER : Infinity;
  };
  const fmt = (x: number, d: number) => `${x.toFixed(d)} ${demo.secondsUnit}`;

  return {
    key: "vantage",
    exp: 1.1,
    bloom: 0.55,
    beats,
    notes: notes.vantage,
    // under the stats stack (3 rows from y 430)
    pill: { slug: vantage.slug, x: 1332, y: 722, delay: 1.8 },
    demo: {
      id: "vantage",
      // once the trace has finished and the stats are in, and in Explore mode
      shown: (beat, bt, exploring) => exploring || (beat === beats.length - 1 && bt >= 1.8),
      dock() {
        // under the front row of the trace, kept on screen
        const [x, y] = ctx.project(cam, frontMid.copy(toW(tr.end / 2, 0, N - 1)));
        return [clamp(x, 420, 1500), clamp(y + 70, 200, 930)];
      },
      click(x, y) {
        // a click on a span that has started opens its card
        ndc.set((x / stage.cssW) * 2 - 1, -(y / stage.cssH) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        const hit = ray.intersectObject(bars, false).find((h) => h.instanceId !== undefined && tr.spans[h.instanceId] && head > spanAt(h.instanceId).s);
        if (!hit || hit.instanceId === undefined) return false;
        vantageLive.set({ selected: hit.instanceId, touched: true });
        return true;
      },
    },
    explore: {
      cam,
      pivot: (out) => out.set(0, 0.3, zOf(3)),
      limits: () => ({ minDist: 2.2, maxDist: 11, minPolar: 0.2, maxPolar: 1.4, floorY: 0.2 }),
      targets: () => targets.filter((_, i) => head > spanAt(i).s + 0.05),
      highlight(id) {
        exploreHl = id === null ? -1 : targets.findIndex((t) => t.id === id);
      },
      syncCamera() {
        for (const m of mats) m.uniforms.uCam.value.copy(cam.position);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(32);
      const t = S.at; // ambient; entry fades use the shot clock S.t
      const lv = vantageLive.get();
      showTrace(lv.trace);
      // the demo's playhead, or the film's
      head = lv.head ?? S.k(0, 0.3, 4.8, lin) * 5.0 + S.k(1, 0, 3.0, lin) * 4.2 + S.k(2, 0, 1.4, out3) * 2.6;
      const fail = clamp((head - failAt()) / 0.4) * (1 - S.k(3, 0, 1.5, lin) * 0.4);
      // once the demo is in use its cards take the right-hand column
      sideA += ((lv.touched ? 1 : 0) - sideA) * Math.min(1, S.dt * 6);
      for (const m of mats) {
        const u = m.uniforms;
        u.uHi.value = exploreHl >= 0 ? exploreHl : (lv.selected ?? -1);
        u.uHead.value = head;
        u.uT.value = t;
        u.uFail.value = fail;
      }
      floorMat.uniforms.uG.value = clamp(S.t / 1.5);
      floorMat.uniforms.uHead.value = head;
      sheet.position.x = X0 + head * SX;
      sheetMat.uniforms.uA.value = clamp(S.t / 1.2) * (1 - S.k(2, 1.2, 2.2, lin));
      dp.scale(cam);
      // camera moves between four framings
      const b = S.beat,
        k = b === 0 ? 1 : S.k(b, 0, beats[b].dur + 0.6, io3);
      pos.lerpVectors(P[Math.max(0, b - 1)], P[b], k);
      look.lerpVectors(L[Math.max(0, b - 1)], L[b], k);
      if (b === 0) {
        const e = 1 - S.k(0, 0, 5, out3);
        pos.x -= e * 0.8;
        pos.z += e * 1.2;
      }
      pos.x += S.mouse.x * 0.3 + Math.sin(t * 0.15) * 0.12;
      pos.y += S.mouse.y * 0.12;
      cam.position.copy(pos);
      aimOffset(cam, pos, look, 0.22, aim);
      cam.lookAt(aim);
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
      const t = S.t;
      // span labels, projected
      font(g, { family: FONT.mono, size: 15, weight: 500 });
      const lab = clamp(t / 1.2) * (1 - S.k(3, 0, 1, lin) * 0.6);
      for (let i = 0; i < N; i++) {
        const s = spanAt(i);
        const f = clamp((head - s.s) / 0.35);
        if (f <= 0) continue;
        const p = ctx.project(cam, toW(s.s, 0.24, i));
        const isF = s.k === 1 && head > failAt();
        g.globalAlpha = f * lab;
        g.fillStyle = isF ? "#ff6a50" : "rgba(239,233,223,.78)";
        g.fillText(s.label, p[0], p[1]);
        if (i === 0) {
          // the trace is illustrative: tag the root span
          const w = g.measureText(s.label).width;
          demoTag(g, ui.demoLabel, p[0] + w + 14, p[1], f * lab);
          font(g, { family: FONT.mono, size: 15, weight: 500 });
          g.globalAlpha = f * lab;
        }
        const done = head >= s.e;
        if (done || isF) {
          const q = ctx.project(cam, toW(Math.min(head, s.e), 0.24, i));
          const txt = isF && !done ? demo.pending : s.k ? `${demo.timeoutPrefix}  ${fmt(s.e - s.s, 1)}` : fmt(s.e - s.s, 2);
          g.textAlign = "right";
          g.fillStyle = isF ? "#ff6a50" : "rgba(239,233,223,.45)";
          g.fillText(txt, q[0], q[1]);
          g.textAlign = "left";
        }
      }
      g.globalAlpha = 1;
      // eval card, beat 2 (the demo shows its own, live)
      const ev = S.k(2, 0.9, 2.0, lin) * (1 - S.k(3, 0, 0.8, lin)) * (1 - sideA);
      if (ev > 0) {
        const p = ctx.project(cam, toW(tr.end, 0.55, 0));
        const x = p[0] + 28,
          y = p[1] - 40,
          w = 330,
          h = 196;
        g.globalAlpha = ev;
        g.fillStyle = "rgba(12,12,14,.86)";
        rrect(g, x, y, w, h, 14);
        g.fill();
        g.strokeStyle = "rgba(239,233,223,.22)";
        g.lineWidth = 1.2;
        g.stroke();
        font(g, { family: FONT.mono, size: 13, weight: 500, ls: 2 });
        g.fillStyle = FAINT;
        g.fillText(tr.eval.title, x + 20, y + 32);
        demoTag(g, ui.demoLabel, x + w - 20, y + 32, ev, "right");
        g.globalAlpha = ev;
        font(g, { family: FONT.mono, size: 15, weight: 400 });
        tr.eval.rows.forEach((r, i) => {
          const yy = y + 70 + i * 32;
          g.fillStyle = DIM;
          g.fillText(r.label, x + 20, yy);
          g.textAlign = "right";
          g.fillStyle = r.alert ? "#ff6a50" : BONE;
          g.fillText(r.value, x + w - 20, yy);
          g.textAlign = "left";
        });
        g.globalAlpha = 1;
      }
      // right column
      const X = 1330,
        MAXW = 500;
      const c0 = S.k(0, 0.5, 2.4, lin) * (1 - S.k(1, 0, 0.6, lin)),
        c1 = S.k(1, 0.6, 2.2, lin) * (1 - S.k(2, 0, 0.6, lin)),
        c2 = S.k(2, 0.3, 1.9, lin) * (1 - S.k(3, 0, 0.6, lin)),
        c3 = S.k(3, 0.3, 1.8, lin) * (1 - sideA);
      scrim(g, "right", Math.max(c0, c1, c2, c3));
      eyebrow(g, vantage.eyebrow, X, 250, Math.max(c0, c1, c2, c3));
      words(g, vantage.title, X, 340, { family: FONT.serif, size: 104, ls: -1.5 }, Math.max(c0, c1, c2, c3));
      words(g, vantage.oneLiner, X, 410, { family: FONT.serif, italic: true, size: 40, stagger: 0.4 }, c0);
      para(g, vantage.facts[0], X, 470, MAXW, { size: 25, weight: 300, color: DIM }, c0);
      para(g, vantage.facts[1], X, 400, MAXW, { size: 25, weight: 300, color: DIM }, c1);
      words(g, copy.failureLines[0], X, 620, { family: FONT.serif, italic: true, size: 34, stagger: 0.4 }, S.k(1, 1.6, 2.8, lin) * (1 - S.k(2, 0, 0.6, lin)));
      words(g, copy.failureLines[1], X, 662, { family: FONT.serif, italic: true, size: 34, stagger: 0.4 }, S.k(1, 1.9, 3.1, lin) * (1 - S.k(2, 0, 0.6, lin)));
      para(g, vantage.facts[2], X, 400, MAXW, { size: 25, weight: 300, color: DIM }, c2);
      stack(g, vantage.stats, X, 430, c3);
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
