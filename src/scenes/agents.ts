import { Color, Mesh, PerspectiveCamera, Scene, SphereGeometry, Vector3 } from "three";
import { anvil, mmas, notes, scenes } from "@/content";
import { aimOffset, dust, points, proxy } from "@/engine/helpers";
import { clamp, fract, io3, lerp, lin, out3 } from "@/engine/math";
import { BONE, DIM, FAINT, FONT, eyebrow, font, para, scrim, words } from "@/engine/text";
import type { ExploreTarget, HotspotView, SceneFactory } from "@/engine/types";
import { BEATS } from "./beats";

/* SCENE: agents that work together: MMAS, then Anvil. Unchanged from legacy. */
export const createAgents: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.agents;
  const scene = new Scene();
  scene.background = new Color(0x030304);
  const cam = new PerspectiveCamera(32, 1, 0.05, 80);
  const MM = [
    [-2.1, 0.05, 0],
    [-0.6, 1.0, -0.35],
    [0.9, 0.05, 0],
    [-0.6, -0.9, 0.35],
    [-0.6, 0.05, 0],
  ].map((v) => new Vector3(...v));
  const AV = [-2.8, -1.4, 0, 1.4, 2.8].map((x) => new Vector3(x, 0.6, 0));
  const EM = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 2],
    ],
    EA = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    K = 72;
  const LM: readonly string[] = [...mmas.architecture.steps, ""],
    LA: readonly string[] = anvil.architecture.steps;
  const nodeFS = `in vec3 vW; uniform vec3 uCam,uC; uniform float uI; in vec3 vN; void main(){ vec3 n=normalize(vN), v=normalize(uCam-vW); float fr=1.-max(dot(n,v),0.); float f2=fr*fr;
      vec3 c=uC*(.05+f2*f2*1.6+pow(max(dot(n,v),0.),3.)*.35*uI)*uI; o=vec4(c,1.); }`;
  const nodeVS = `in vec3 position,normal; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const sg = ctx.track(new SphereGeometry(0.17, 48, 32));
  const hitG = ctx.track(new SphereGeometry(0.36, 16, 12));
  const nodes = [0, 1, 2, 3, 4].map(() => {
    const mat = ctx.raw(nodeVS, nodeFS, { uCam: { value: new Vector3() }, uC: { value: new Vector3(1, 0.93, 0.84) }, uI: { value: 0 } });
    const m = new Mesh(sg, mat);
    // a node and its halo read bigger than the sphere: raycast a larger proxy
    const hit = proxy(hitG);
    m.add(hit);
    scene.add(m);
    return { m, u: mat.uniforms, hit };
  });
  const halos = points(ctx, 5, 1.3);
  scene.add(halos.obj);
  const E = EM.length + EA.length,
    flow = points(ctx, E * K, 0.07);
  scene.add(flow.obj);
  for (let e = 0; e < E; e++)
    for (let j = 0; j < K; j++) {
      flow.s[e * K + j] = 0.55;
      flow.r[e * K + j] = e === 3 ? 1 : 0;
    }
  const bg = dust(ctx, 600, [-10, 10, -5, 5, -10, -2], 13, 0.035, 0.3);
  scene.add(bg.obj);
  const cur = [0, 1, 2, 3, 4].map(() => new Vector3()),
    pos = new Vector3(),
    look = new Vector3(),
    aim = new Vector3();
  const A = new Vector3(),
    B = new Vector3(),
    C = new Vector3(),
    Q = new Vector3(),
    tmpQ = new Vector3(),
    tmpQ2 = new Vector3();
  let morph = 0;
  const nodeOn = [0, 0, 0, 0, 0];
  /* ---- Explore mode: each node's job; MMAS until the morph, then Anvil ---- */
  let hl = -1;
  const mmasSpots: Readonly<Record<string, HotspotView>> = mmas.hotspots,
    anvilSpots: Readonly<Record<string, HotspotView>> = anvil.hotspots;
  const nodeTarget = (i: number, anvilPhase: boolean): ExploreTarget => ({
    id: `${anvilPhase ? "anvil" : "mmas"}-${i}`,
    hit: nodes[i].hit,
    anchor: (out) => out.copy(cur[i]).add(tmpQ2.set(0.3, 0.12, 0)),
    info: () => ({ ...(anvilPhase ? anvilSpots[LA[i]] : mmasSpots[LM[i]]) }),
  });
  const mmasTargets = [0, 1, 2, 3].map((i) => nodeTarget(i, false)),
    anvilTargets = [0, 1, 2, 3, 4].map((i) => nodeTarget(i, true));
  return {
    key: "agents",
    exp: 1.1,
    bloom: 0.65,
    // beat 0 is the headline (no pill), beat 1 MMAS (under its stack line), beat 2 Anvil (under its paragraph)
    pill: [null, { slug: mmas.slug, x: 144, y: 730, delay: 2.6 }, { slug: anvil.slug, x: 614, y: 846, delay: 3.2 }],
    explore: {
      cam,
      pivot(out) {
        const on = cur.filter((_, i) => nodeOn[i] > 0.5);
        out.set(0, 0, 0);
        on.forEach((p) => out.add(p));
        return on.length ? out.divideScalar(on.length) : out;
      },
      limits: () => ({ minDist: morph > 0.5 ? 4 : 3.2, maxDist: 14, minPolar: 0.3, maxPolar: 2.85 }),
      targets: () => (morph > 0.5 ? anvilTargets : mmasTargets).filter((t) => nodeOn[+t.id.slice(-1)] > 0.5),
      highlight(id) {
        hl = id === null ? -1 : +id.slice(-1);
      },
      syncCamera() {
        for (const n of nodes) n.u.uCam.value.copy(cam.position);
      },
    },
    beats: BEATS.agents,
    notes: notes.agents,
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(32);
      const t = S.at; // ambient: bob, edge pulses, sway
      morph = S.k(2, 0, 2.2, io3);
      for (let i = 0; i < 5; i++) {
        cur[i].lerpVectors(MM[i], AV[i], morph);
        cur[i].y += Math.sin(t * 0.7 + i * 1.7) * 0.04;
        nodeOn[i] = i < 4 ? S.k(0, 0.2 + i * 0.22, 1.0 + i * 0.22, out3) : morph;
        nodes[i].m.position.copy(cur[i]);
        nodes[i].m.scale.setScalar(Math.max(0.001, nodeOn[i]));
      }
      // edges
      const edgeOn = S.k(0, 1.0, 2.2, lin);
      let idx = 0;
      const sets: [number[][], number, number][] = [
        [EM, (1 - morph) * edgeOn, 0.32],
        [EA, morph, 0.18],
      ];
      const hit = [0, 0, 0, 0, 0];
      for (const [list, wgt, bend] of sets)
        for (let e = 0; e < list.length; e++) {
          const [a, b] = list[e];
          A.copy(cur[a]);
          B.copy(cur[b]);
          const dx = B.x - A.x,
            dy = B.y - A.y,
            len = Math.hypot(dx, dy) || 1;
          C.set((A.x + B.x) / 2 - (dy / len) * len * bend, (A.y + B.y) / 2 + (dx / len) * len * bend, (A.z + B.z) / 2 + 0.25);
          const ph = fract(t * 0.42 + e * 0.25 + (list === EA ? 0.13 : 0));
          hit[b] += wgt * Math.exp(-Math.pow((1 - ph) * 6, 2));
          for (let j = 0; j < K; j++) {
            const s = j / (K - 1),
              u = 1 - s;
            Q.set(u * u * A.x + 2 * u * s * C.x + s * s * B.x, u * u * A.y + 2 * u * s * C.y + s * s * B.y, u * u * A.z + 2 * u * s * C.z + s * s * B.z);
            const i3 = (idx * K + j) * 3;
            flow.pos[i3] = Q.x;
            flow.pos[i3 + 1] = Q.y;
            flow.pos[i3 + 2] = Q.z;
            const x = (s - ph) * 10;
            const reach = clamp((edgeOn * 1.4 - s) * 4);
            flow.a[idx * K + j] = wgt * reach * (0.1 + 1.3 * Math.exp(-x * x)) * Math.min(1, nodeOn[a] * 2);
          }
          idx++;
        }
      flow.dirty();
      flow.scale(cam);
      for (let i = 0; i < 5; i++) {
        const I = nodeOn[i] * (0.9 + Math.min(1.2, hit[i] * 1.4));
        nodes[i].u.uI.value = I * (i === hl ? 1.6 : 1);
        halos.pos[i * 3] = cur[i].x;
        halos.pos[i * 3 + 1] = cur[i].y;
        halos.pos[i * 3 + 2] = cur[i].z;
        halos.a[i] = nodeOn[i] * (0.18 + 0.35 * Math.min(1, hit[i]));
      }
      halos.dirty();
      halos.scale(cam);
      bg.scale(cam);
      // camera
      pos.set(S.mouse.x * 0.4 + Math.sin(t * 0.12) * 0.25, 0.5 + S.mouse.y * 0.2, lerp(7.6, 8.2, morph));
      look.set(lerp(-0.6, 0, morph), lerp(0.05, -0.9, morph), 0);
      cam.position.copy(pos);
      aimOffset(cam, pos, look, lerp(-0.27, 0, morph), aim);
      cam.lookAt(aim);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      for (const n of nodes) n.u.uCam.value.copy(cam.position);
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      // node labels
      font(g, { family: FONT.mono, size: 14, weight: 500, ls: 2.5 });
      g.textAlign = "center";
      for (let i = 0; i < 5; i++) {
        if (nodeOn[i] < 0.05) continue;
        const p = ctx.project(cam, tmpQ.copy(cur[i]).add(tmpQ2.set(0, -0.36, 0)));
        const lm = LM[i],
          la = LA[i];
        if (lm && morph < 1) {
          g.globalAlpha = nodeOn[i] * (1 - morph) * 0.85;
          g.fillStyle = i === 3 ? "#ff8a70" : BONE;
          g.fillText(lm, p[0], p[1]);
        }
        if (morph > 0) {
          g.globalAlpha = morph * 0.85;
          g.fillStyle = BONE;
          g.fillText(la, p[0], p[1]);
        }
      }
      g.textAlign = "left";
      g.globalAlpha = 1;
      const X = 140;
      const c0 = S.k(0, 0.4, 2.0, lin) * (1 - S.k(1, 0, 0.6, lin));
      const c1 = S.k(1, 0.3, 1.8, lin) * (1 - S.k(2, 0, 0.8, lin));
      const c2 = S.k(2, 1.2, 2.8, lin);
      scrim(g, "left", Math.max(c0, c1) * 0.8);
      scrim(g, "bottom", c2);
      words(g, copy.headlineLines[0], X, 440, { family: FONT.serif, size: 110, ls: -2 }, c0);
      words(g, copy.headlineLines[1], X, 550, { family: FONT.serif, size: 110, ls: -2 }, S.k(0, 0.7, 2.3, lin) * (1 - S.k(1, 0, 0.6, lin)));
      eyebrow(g, mmas.eyebrow, X, 270, c1);
      words(g, mmas.title, X, 380, { family: FONT.serif, size: 130, ls: -2 }, c1);
      para(g, `${mmas.oneLiner} ${mmas.facts[0]}`, X + 4, 460, 600, { size: 27, weight: 300, color: DIM }, S.k(1, 0.6, 2.2, lin) * (1 - S.k(2, 0, 0.8, lin)));
      words(g, copy.mmasStackLine, X + 4, 690, { family: FONT.mono, size: 17, weight: 500, color: FAINT, ls: 1 }, S.k(1, 1.4, 2.6, lin) * (1 - S.k(2, 0, 0.8, lin)));
      eyebrow(g, anvil.eyebrow, X, 690, c2);
      words(g, anvil.title, X, 820, { family: FONT.serif, size: 140, ls: -2 }, c2);
      para(g, `${anvil.oneLiner} ${anvil.facts[0]}`, X + 470, 740, 1000, { size: 26, weight: 300, color: DIM }, S.k(2, 1.6, 3.2, lin));
      words(g, copy.anvilFooter, X + 4, 950, { family: FONT.mono, size: 17, weight: 500, color: FAINT, ls: 0.5 }, S.k(2, 2.2, 3.6, lin));
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
