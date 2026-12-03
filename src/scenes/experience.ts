import { AdditiveBlending, BoxGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from "three";
import { jobs, notes, scenes, SEP } from "@/content";
import { VW } from "@/engine/helpers";
import { clamp, lin, mulberry, out3 } from "@/engine/math";
import { BONE, DIM, FAINT, FONT, eyebrow, para, scrim, words } from "@/engine/text";
import type { SceneFactory } from "@/engine/types";

/* SCENE: experience, a corridor of light with one door per job. Unchanged from legacy. */
export const createExperience: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.experience;
  const scene = new Scene();
  scene.background = new Color(0x020203);
  const cam = new PerspectiveCamera(40, 1, 0.05, 80);
  const L = 44,
    RINGS = 74,
    rng = mulberry(31);
  const slots = [
    [-1.7, -1.15],
    [1.7, -1.15],
    [-1.7, 1.15],
    [1.7, 1.15],
    [-2.4, -0.45],
    [2.4, -0.45],
    [-2.4, 0.45],
    [2.4, 0.45],
    [-0.55, -1.15],
    [0.55, -1.15],
    [0, 1.15],
  ];
  const list: [number, number, number, number, number][] = [];
  for (let j = 0; j < RINGS; j++)
    for (const s of slots) {
      if (rng() < 0.3) continue;
      list.push([s[0], s[1], (j * L) / RINGS + rng() * 0.3, 0.25 + rng() * 0.7, rng() < 0.035 ? 1 : 0]);
    }
  const N = list.length,
    geo = ctx.track(new BoxGeometry(1, 1, 1));
  geo.translate(0, 0, -0.5);
  const aZ = new Float32Array(N),
    aRed = new Float32Array(N);
  const meshMat = ctx.raw(
    `in vec3 position; in mat4 instanceMatrix; in float aZ,aRed; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uTravel,uStretch; out float vD,vR;
    void main(){ vec3 p=position; p.z*=uStretch; vec4 lp=instanceMatrix*vec4(p,1.); float zz=-mod(aZ+uTravel,${L}.)+2.; lp.z+=zz; vD=-lp.z; vR=aRed; gl_Position=projectionMatrix*viewMatrix*modelMatrix*lp; }`,
    `in float vD,vR; uniform float uOn; void main(){ vec3 tint=mix(vec3(1.,.93,.84),vec3(1.,.28,.11)*1.6,vR); float f=exp(-max(vD,0.)*.075)*smoothstep(${L - 2}.,${L - 9}.,vD)*smoothstep(-2.,.6,vD); o=vec4(tint*f*1.1*uOn,1.); }`,
    { uTravel: { value: 0 }, uStretch: { value: 1 }, uOn: { value: 0 } },
  );
  const mesh = new InstancedMesh(geo, meshMat, N);
  const m4 = new Matrix4();
  list.forEach((s, i) => {
    m4.makeScale(0.02, 0.02, s[3]).setPosition(s[0], s[1], 0);
    mesh.setMatrixAt(i, m4);
    aZ[i] = s[2];
    aRed[i] = s[4];
  });
  geo.setAttribute("aZ", new InstancedBufferAttribute(aZ, 1));
  geo.setAttribute("aRed", new InstancedBufferAttribute(aRed, 1));
  mesh.frustumCulled = false;
  scene.add(mesh);
  // a faint floor sheen
  const floorMat = ctx.raw(
    VW,
    `in vec3 vW; uniform float uOn; void main(){ float f=exp(-abs(vW.x)*.9)*exp(-max(-vW.z,0.)*.05); o=vec4(vec3(.02,.019,.018)*f*uOn,1.); }`,
    { uOn: { value: 0 } },
    { transparent: true, blending: AdditiveBlending, depthWrite: false },
  );
  const floor = new Mesh(new PlaneGeometry(6, 60), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1.2, -20);
  scene.add(floor);
  /*
   * Distance travelled down the corridor. Legacy integrated
   * travel += dt * (1.1 + 9 * burst^2) every frame, burst = sin(pi * clamp(bt / 1.4)).
   * Here it is the same integral in closed form, so it rewinds with the scroll:
   * each finished beat's burst adds 9 * 0.7, the current one 9 * F(min(bt, 1.4)).
   */
  const RAMP = 1.4;
  const burstArea = (s: number) => s / 2 - (RAMP / (4 * Math.PI)) * Math.sin((2 * Math.PI * s) / RAMP);
  const travelAt = (at: number, beat: number, bt: number) =>
    1.1 * at + 9 * (beat * burstArea(RAMP) + burstArea(clamp(bt, 0, RAMP)));
  const look = new Vector3();
  const beats = [
    { dur: 2.2, hold: 4.4 },
    { dur: 2.2, hold: 4.2 },
    { dur: 2.2, hold: 5.0 },
  ] as const;
  return {
    key: "experience",
    exp: 1.05,
    bloom: 0.7,
    beats,
    notes: notes.experience,
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(40);
      const t = S.at; // ambient: corridor drift, sway; the entry fade uses the shot clock S.t
      const burst = Math.sin(Math.PI * S.k(S.beat, 0, RAMP, lin));
      const u = meshMat.uniforms;
      u.uTravel.value = travelAt(t, S.beat, S.bt);
      u.uStretch.value = 1 + burst * burst * 5;
      u.uOn.value = clamp(S.t / 1.2);
      floorMat.uniforms.uOn.value = clamp(S.t / 1.2);
      cam.position.set(S.mouse.x * 0.18 + Math.sin(t * 0.4) * 0.05, S.mouse.y * 0.1 + Math.sin(t * 0.33) * 0.04, 0);
      look.set(-3.4 + S.mouse.x * 0.3, 0, -10);
      cam.lookAt(look);
      cam.rotation.z += Math.sin(t * 0.2) * 0.01 + burst * 0.015;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const X = 140,
        b = S.beat,
        J = jobs[b];
      const k = S.k(b, 0.5, 2.0, lin) * (b < 2 ? 1 - clamp((S.bt - (beats[b].dur + beats[b].hold - 0.5)) / 0.5) : 1);
      scrim(g, "left", 0.75);
      eyebrow(g, copy.eyebrow(J.n), X, 300, k);
      words(g, J.company, X, 450, { family: FONT.serif, size: 160, ls: -3 }, k);
      words(g, J.subtitle.join(SEP), X + 6, 520, { size: 28, weight: 400, color: BONE, stagger: 0.4 }, S.k(b, 0.8, 2.2, lin) * (k > 0 ? 1 : 0) * Math.min(1, k * 3));
      para(g, J.body, X + 6, 590, 640, { size: 26, weight: 300, color: DIM }, S.k(b, 1.2, 2.6, lin) * Math.min(1, k * 3));
      if ("metric" in J) {
        const m = J.metric;
        const kk = S.k(b, 1.6, 3.0, lin) * Math.min(1, k * 3);
        words(g, Math.round(m.value * out3(kk)) + m.suffix, X, 880, { family: FONT.serif, size: 130, ls: -3, rise: 0, color: "#ff6a50" }, kk);
        words(g, m.label, X + 8, 928, { size: 22, color: FAINT }, kk);
      }
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
