import { AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from "three";
import { notes, scenes, ui, wallProjects } from "@/content";
import { deckActions } from "@/engine/actions";
import { dust, mirrorOf, VW } from "@/engine/helpers";
import { clamp, io3, lerp, lin, out3 } from "@/engine/math";
import { BONE, DIM, FONT, font, rrect, words, wrap } from "@/engine/text";
import type { ExploreTarget, SceneFactory, StageLink } from "@/engine/types";

/* SCENE: the wall, more of the work, one card each. Unchanged from legacy except card timing (see below). */
export const createWall: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.wall;
  const scene = new Scene();
  scene.background = new Color(0x030304);
  const cam = new PerspectiveCamera(30, 1, 0.05, 80);
  const CARDS = wallProjects.map((p) => ({ tag: p.wall.tag, title: p.title, desc: p.oneLiner, footer: p.wall.footer }));
  const CW = 1.8,
    CH = 1.2,
    GAP = 2.2,
    FY = -CH / 2 - 0.16,
    NC = CARDS.length;
  const cvsW = 1080,
    cvsH = 720;
  const cvs = `in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vU; out vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const cfs = `in vec2 vU; in vec3 vW; uniform sampler2D tT; uniform float uA,uT,uDim,uSeed,uFloor;
    void main(){ vec4 t=texture(tT,vU); if(t.a<.01) discard; vec3 c=pow(t.rgb,vec3(2.2))*1.25;
      float sw=vU.x+vU.y*.35-(fract(uT*.07+uSeed)*3.2-1.1); c+=vec3(1.,.95,.9)*exp(-sw*sw*80.)*.035;
      if(uDim<.5) c*=exp(-max(uFloor-vW.y,0.)*2.6);
      o=vec4(c*uDim*uA,t.a*uA); }`;
  const geo = ctx.track(new PlaneGeometry(CW, CH));
  const row = new Group(),
    mrow = new Group();
  scene.add(row, mirrorOf(mrow, FY));
  const items = CARDS.map((d, i) => {
    const c = document.createElement("canvas");
    c.width = cvsW;
    c.height = cvsH;
    const tex = ctx.track(new CanvasTexture(c));
    tex.anisotropy = 4;
    const u = { tT: { value: tex }, uA: { value: 0 }, uT: { value: 0 }, uDim: { value: 1 }, uSeed: { value: i * 0.37 }, uFloor: { value: FY } };
    const m = new Mesh(geo, ctx.raw(cvs, cfs, u, { transparent: true, depthWrite: false }));
    const mm = new Mesh(
      geo,
      ctx.raw(cvs, cfs, { ...u, uDim: { value: 0.16 } }, { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }),
    );
    const x = i * GAP;
    m.position.set(x, 0, 0);
    mm.position.set(x, 0, 0);
    row.add(m);
    mrow.add(mm);
    return { d, c, tex, m, mm, x, drawn: false };
  });
  function draw(it: (typeof items)[number], i: number) {
    const g = it.c.getContext("2d");
    if (!g) return;
    const w = cvsW,
      h = cvsH,
      { tag, title, desc, footer } = it.d;
    g.clearRect(0, 0, w, h);
    rrect(g, 4, 4, w - 8, h - 8, 34);
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, "rgba(20,20,23,.96)");
    gr.addColorStop(1, "rgba(9,9,11,.96)");
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = "rgba(239,233,223,.20)";
    g.lineWidth = 3;
    g.stroke();
    font(g, { family: FONT.mono, size: 24, weight: 500, ls: 4 });
    g.fillStyle = tag === "LIVE" ? "#ff6a50" : "rgba(239,233,223,.5)";
    g.fillText(tag, 64, 96);
    g.textAlign = "right";
    g.fillStyle = "rgba(239,233,223,.32)";
    g.fillText(String(i + 1).padStart(2, "0") + " / " + NC, w - 64, 96);
    g.textAlign = "left";
    font(g, { family: FONT.serif, size: title.length > 18 ? 76 : 96, ls: -1 });
    g.fillStyle = BONE;
    g.fillText(title, 60, 232);
    const ls = wrap(g, desc, w - 128, { size: 42, weight: 300 });
    font(g, { size: 42, weight: 300 });
    g.fillStyle = "rgba(239,233,223,.76)";
    ls.slice(0, 4).forEach((l, k) => g.fillText(l, 64, 318 + k * 58));
    font(g, { family: FONT.mono, size: 24, weight: 400, ls: 1 });
    g.fillStyle = "rgba(239,233,223,.45)";
    g.fillText(footer, 64, h - 64);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    it.tex.needsUpdate = true;
    it.drawn = true;
  }
  // Card textures are static, so they're drawn only once every face they use has loaded.
  let fontsReady = false;
  const cardFaces = [
    `500 24px ${FONT.mono}`,
    `400 24px ${FONT.mono}`,
    `400 76px ${FONT.serif}`,
    `400 96px ${FONT.serif}`,
    `300 42px ${FONT.sans}`,
  ];
  Promise.all(cardFaces.map((f) => document.fonts.load(f)))
    .then(() => document.fonts.ready)
    .then(() => {
      fontsReady = true;
    });
  const dp = dust(ctx, 300, [-6, 26, -1, 3.5, -6, 1], 21, 0.03, 0.3);
  scene.add(dp.obj);
  const floor = new Mesh(
    new PlaneGeometry(80, 30),
    ctx.raw(VW, `in vec3 vW; void main(){ float n=vn(vW.xz*24.); o=vec4(vec3(.003)*n,.84); }`, {}, { transparent: true, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FY;
  scene.add(floor);
  const STOPS = [GAP * 0.5, GAP * 2.5, GAP * 4.5, GAP * 6.5, GAP * 8.5];
  const pos = new Vector3(),
    look = new Vector3();
  let ghBox: StageLink[] | null = null,
    camX = 0;
  /* ---- Explore mode: each card opens its project's panel ---- */
  let hl = -1;
  const targets: ExploreTarget[] = items.map((it, i) => {
    const p = wallProjects[i];
    return {
      id: p.slug,
      hit: it.m,
      anchor: (out) => it.m.localToWorld(out.set(CW / 2 + 0.05, 0.3, 0)),
      info: () => ({
        title: p.title,
        body: `${p.oneLiner}\n\n${p.wall.footer}`,
        action: { label: ui.explore.openProject, run: () => deckActions.openProject(p.slug) },
      }),
    };
  });
  return {
    key: "wall",
    exp: 1.05,
    bloom: 0.4,
    beats: [
      { dur: 2.6, hold: 2.6 },
      { dur: 1.8, hold: 3.0 },
      { dur: 1.8, hold: 3.0 },
      { dur: 1.8, hold: 3.0 },
      { dur: 1.8, hold: 4.4 },
    ],
    notes: notes.wall,
    explore: {
      cam,
      pivot: (out) => out.set(camX, 0, 0),
      limits: () => ({ minDist: 2.2, maxDist: 9, minPolar: 0.95, maxPolar: 1.75, minAzimuth: -1.1, maxAzimuth: 1.1, floorY: FY + 0.12 }),
      targets: () => targets.filter((_, i) => items[i].m.material.uniforms.uA.value > 0.5),
      highlight(id) {
        hl = id === null ? -1 : targets.findIndex((t) => t.id === id);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(30);
      const t = S.at; // ambient; the entry fade uses the shot clock S.t
      if (fontsReady) items.forEach((it, i) => {
        if (!it.drawn) draw(it, i);
      });
      const b = S.beat;
      const from = b === 0 ? STOPS[0] - 2.4 : STOPS[b - 1],
        to = STOPS[b];
      camX = lerp(from, to, S.k(b, 0, b === 0 ? 3.4 : 1.9, io3));
      items.forEach((it, i) => {
        it.m.material.uniforms.uDim.value = i === hl ? 1.35 : 1;
        const a = clamp((camX + 3.4 - it.x) / 1.4) * clamp(S.t / 0.8);
        const rot = (1 - out3(a)) * 1.1 + clamp((camX - it.x) * 0.06, -0.18, 0.18);
        for (const m of [it.m, it.mm]) {
          const u = m.material.uniforms;
          u.uA.value = out3(a);
          u.uT.value = t;
          m.rotation.y = rot;
          m.position.y = (1 - out3(a)) * -0.25;
        }
      });
      dp.scale(cam);
      pos.set(camX + S.mouse.x * 0.25, 0.16 + S.mouse.y * 0.1, 5.9);
      look.set(camX + S.mouse.x * 0.08, 0.0, 0);
      cam.position.copy(pos);
      cam.lookAt(look);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const a = S.k(0, 0.3, 1.8, lin) * (1 - S.k(1, 0, 0.8, lin));
      words(g, copy.title, 140, 190, { family: FONT.serif, size: 92, ls: -1.5 }, a);
      words(g, copy.lead, 146, 244, { size: 26, weight: 300, color: DIM }, S.k(0, 0.8, 2.2, lin) * (1 - S.k(1, 0, 0.8, lin)));
      const e = S.k(4, 1.0, 2.4, lin);
      words(g, copy.outro, 140, 190, { family: FONT.serif, size: 92, ls: -1.5 }, e);
      const w = words(g, copy.githubLine, 146, 248, { size: 26, weight: 500, rise: 6 }, S.k(4, 1.5, 2.7, lin));
      ghBox = S.beat === 4 && S.bt > 2.4 ? [{ x: 146, y: 220, w, h: 38, href: copy.githubLink.href, label: copy.githubLink.label }] : null;
    },
    link() {
      return ghBox;
    },
    dispose() {
      items.forEach((it) => {
        it.c.width = it.c.height = 0;
      });
      ctx.dispose(scene);
    },
  };
};
