import { AdditiveBlending, Color, CylinderGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, Vector3 } from "three";
import { notes, scenes, SEP, ui, upsosh } from "@/content";
import { deckActions } from "@/engine/actions";
import { upsoshLive } from "@/demos/upsosh/state";
import { aimOffset, dust, points, proxy, VW } from "@/engine/helpers";
import { clamp, io3, lerp, lin, mulberry, out3 } from "@/engine/math";
import { BONE, DIM, FAINT, FONT, RED, demoTag, eyebrow, font, para, rrect, scrim, words } from "@/engine/text";
import type { ExploreTarget, SceneFactory } from "@/engine/types";

/* SCENE: upSosh, a city at night and the small events in it. Unchanged from legacy. */
export const createUpsosh: SceneFactory = (ctx) => {
  const { R, stage } = ctx;
  const copy = scenes.upsosh;
  const demo = copy.demo;
  const scene = new Scene();
  scene.background = new Color(0x020203);
  const cam = new PerspectiveCamera(34, 1, 0.05, 120);
  const XZ: [number, number][] = [
    [-2.6, -1.0],
    [1.9, -2.3],
    [3.3, 1.1],
    [-0.5, 1.9],
    [-4.2, 1.7],
    [0.9, -0.15],
  ];
  const PINS = XZ.map(([x, z], i) => ({ x, z, label: demo.pins[i] }));
  const pinU = Array.from({ length: 6 }, () => new Vector3(0, 0, 0));
  const mapMat = ctx.raw(
    VW,
    `in vec3 vW; uniform float uT,uOn; uniform vec3 uPins[6];
    float iso(float n,float w){ float d=abs(n-.5)/max(fwidth(n),1e-5); return smoothstep(w,0.,d); }
    void main(){ vec2 p=vW.xz;
      float dens=smoothstep(.28,.72,fbm(p*.15+3.))*exp(-length(p*vec2(.8,1.))*.05);
      vec2 w=(p+vec2(fbm(p*.25),fbm(p*.25+7.))*1.8)*1.7; vec2 gq=abs(fract(w)-.5)/max(fwidth(w),vec2(1e-5)); float grid=smoothstep(1.1,0.,min(gq.x,gq.y));
      vec2 w2=w*2.3+5.; vec2 gq2=abs(fract(w2)-.5)/max(fwidth(w2),vec2(1e-5)); float lanes=smoothstep(.9,0.,min(gq2.x,gq2.y));
      float art=iso(vn(p*.13),1.6)+iso(vn(p*.09+9.),1.6)+iso(vn(p*.21+3.),1.2)*.5;
      float rx=p.x-(-1.0+sin(p.y*.32)*1.6+sin(p.y*.11)*2.); float water=smoothstep(.04,-.04,abs(rx)-.38);
      vec2 id=floor(p*14.); float lt=step(.7,h12(id))*smoothstep(.16,.0,length(fract(p*14.)-.5))*(.6+.4*sin(uT*1.3+h12(id+4.)*40.));
      vec3 warm=vec3(1.,.8,.58);
      vec3 c=vec3(.0028,.003,.0038);
      c+=warm*(grid*.06+lanes*.025)*dens+warm*art*(.10+.35*dens)+warm*lt*dens*.9;
      c*=1.-water*.6;
      for(int i=0;i<6;i++){ vec3 P=uPins[i]; if(P.z<.01) continue; float d=length(p-P.xy); float ph=fract(uT*.55+float(i)*.17)*.9; float e=(d-ph)*14.; float ring=exp(-e*e)*(1.-ph/.9);
        c+=vec3(1.,.30,.12)*(ring*.45+exp(-d*d*140.)*1.6+exp(-d*2.5)*.03)*P.z; }
      c*=uOn*exp(-length(p)*.035);
      o=vec4(c,1.); }`,
    { uT: { value: 0 }, uOn: { value: 0 }, uPins: { value: pinU } },
  );
  const map = new Mesh(new PlaneGeometry(40, 26, 1, 1), mapMat);
  map.rotation.x = -Math.PI / 2;
  scene.add(map);
  // beams
  const bG = ctx.track(new CylinderGeometry(0.012, 0.012, 1, 8, 1, true));
  bG.translate(0, 0.5, 0);
  const bF = `in vec3 vW; in vec2 vU; uniform float uA; void main(){ float y=vU.y; float a=(1.-y); a*=a; o=vec4(vec3(1.,.36,.16)*a*uA*2.2,1.); }`;
  const beams = PINS.map((p) => {
    const mat = ctx.raw(VW, bF, { uA: { value: 0 } }, { transparent: true, blending: AdditiveBlending, depthWrite: false });
    const m = new Mesh(bG, mat);
    m.position.set(p.x, 0, p.z);
    scene.add(m);
    return { m, u: mat.uniforms };
  });
  const tops = points(ctx, 6, 0.5);
  tops.u.uCol.value.set(1, 0.4, 0.2);
  scene.add(tops.obj);
  const motes = dust(ctx, 300, [-12, 12, 0.2, 3.5, -9, 6], 5, 0.03, 0.25);
  scene.add(motes.obj);
  const pos = new Vector3(),
    look = new Vector3(),
    aim = new Vector3(),
    tops3 = PINS.map(() => new Vector3());
  const pinOn = new Array<number>(6).fill(0);
  /* ---- Explore mode: the pins (drawn as points, so raycast proxy spheres at their tops) ---- */
  let hl = -1;
  const hitG = ctx.track(new SphereGeometry(0.4, 16, 12));
  const pinHits = PINS.map(() => {
    const m = proxy(hitG);
    scene.add(m);
    return m;
  });
  const targets: ExploreTarget[] = PINS.map((p, i) => ({
    id: `pin-${i}`,
    hit: pinHits[i],
    anchor: (out) => out.set(tops3[i].x + 0.3, tops3[i].y, tops3[i].z),
    info: () => ({
      title: p.label,
      body: upsosh.hotspots.pin.body,
      demo: upsosh.hotspots.pin.demo,
      action: { label: ui.explore.book, run: () => deckActions.openBooking(p.label, i) },
    }),
  }));
  /* ---- the booking demo: a burst of vermilion at the pin when a booking goes through ---- */
  const BURST = 96,
    BURST_LIFE = 1.6;
  const burst = points(ctx, BURST, 0.14, [1, 0.29, 0.18]);
  const vel: number[] = [];
  const rng = mulberry(31);
  for (let i = 0; i < BURST; i++) {
    // an upward fountain: mostly out and up, a few straight up
    const th = rng() * Math.PI * 2,
      up = 0.35 + rng() * 0.65,
      sp = 1.2 + rng() * 2.2;
    vel.push(Math.cos(th) * sp * (1 - up * 0.5), up * sp * 1.6, Math.sin(th) * sp * (1 - up * 0.5));
    burst.s[i] = 0.6 + rng() * 0.8;
    burst.a[i] = 0;
  }
  scene.add(burst.obj);
  const titleLine = `${upsosh.oneLiner} ${upsosh.facts[0]}`;
  const stackLine = upsosh.stack.join(SEP);
  return {
    key: "upsosh",
    exp: 1.1,
    bloom: 0.6,
    beats: [
      { dur: 2.6, hold: 2.4 },
      { dur: 2.8, hold: 3.6 },
      { dur: 3.2, hold: 4.6 },
    ],
    notes: notes.upsosh,
    // under the stack line
    pill: { slug: upsosh.slug, x: 144, y: 826, delay: 2.8 },
    demo: {
      id: "upsosh",
      // once the film's card is fully in; in Explore, once a pin's Book button asks for it
      shown: (beat, bt, exploring) => (beat === 2 && bt >= 2.2) || (exploring && upsoshLive.get().request > 0),
      // the card's top-right corner, where the film draws its own
      dock: () => [1770, 300],
    },
    explore: {
      cam,
      pivot: (out) => out.set(0, 0, -0.2),
      limits: () => ({ minDist: 4, maxDist: 20, minPolar: 0.12, maxPolar: 1.2, floorY: 0.5 }),
      targets: () => targets.filter((_, i) => pinOn[i] > 0.5),
      highlight(id) {
        hl = id === null ? -1 : +id.slice(4);
      },
    },
    update(S) {
      cam.aspect = stage.cssW / stage.cssH;
      cam.fov = ctx.fitFov(34);
      const t = S.at; // ambient: map flow, pin pulse, slow orbit
      mapMat.uniforms.uT.value = t;
      mapMat.uniforms.uOn.value = S.k(0, 0, 2.2, out3);
      for (let i = 0; i < 6; i++) {
        const a = S.k(1, 0.2 + i * 0.32, 1.1 + i * 0.32, out3);
        pinOn[i] = a;
        pinU[i].set(PINS[i].x, PINS[i].z, a); // world x,z
        const h = a * (1.1 + (i % 3) * 0.35);
        beams[i].m.scale.set(1, Math.max(0.001, h), 1);
        beams[i].u.uA.value = a;
        tops3[i].set(PINS[i].x, h, PINS[i].z);
        tops.pos[i * 3] = tops3[i].x;
        tops.pos[i * 3 + 1] = tops3[i].y;
        tops.pos[i * 3 + 2] = tops3[i].z;
        tops.a[i] = a * (0.7 + 0.3 * Math.sin(t * 3 + i));
        if (i === hl) {
          beams[i].u.uA.value *= 2;
          tops.a[i] *= 1.6;
        }
        pinHits[i].position.copy(tops3[i]);
        pinHits[i].updateMatrixWorld();
      }
      tops.dirty();
      tops.scale(cam);
      // the booking burst, fountaining from the booked pin's top and falling back
      const lv = upsoshLive.get();
      const age = (performance.now() - lv.burstAt) / 1000;
      const live = age >= 0 && age < BURST_LIFE;
      if (live) {
        const o = tops3[lv.pin] ?? tops3[0];
        const fade = 1 - age / BURST_LIFE;
        for (let i = 0; i < BURST; i++) {
          burst.pos[i * 3] = o.x + vel[i * 3] * age;
          burst.pos[i * 3 + 1] = o.y + vel[i * 3 + 1] * age - 1.6 * age * age;
          burst.pos[i * 3 + 2] = o.z + vel[i * 3 + 2] * age;
          burst.a[i] = fade * fade * clamp(age * 12);
        }
        beams[lv.pin].u.uA.value *= 1 + 2.5 * fade;
        tops.a[lv.pin] *= 1 + 1.5 * fade;
        tops.dirty();
        burst.dirty();
      } else if (burst.a[0] !== 0) {
        burst.a.fill(0);
        burst.dirty();
      }
      burst.obj.visible = live;
      burst.scale(cam);
      motes.scale(cam);
      const orb = t * 0.03,
        b2 = S.k(2, 0, 3, io3);
      pos.set(
        Math.sin(orb) * 1.2 + S.mouse.x * 0.4,
        lerp(13, 10.2, S.k(0, 0, 5, out3)) + S.mouse.y * 0.2,
        lerp(9.2, 7.4, S.k(0, 0, 5, out3)) + b2 * 0.4,
      );
      look.set(0, 0, -0.2);
      cam.position.copy(pos);
      aimOffset(cam, pos, look, lerp(0, 0.0, b2), aim);
      cam.lookAt(aim);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
    render(rt) {
      R.setRenderTarget(rt);
      R.render(scene, cam);
    },
    text(g, S) {
      const X = 140;
      // pin labels
      font(g, { family: FONT.mono, size: 13, weight: 500, ls: 2 });
      g.textAlign = "center";
      const lab = 1 - S.k(2, 0, 1, lin) * 0.55;
      for (let i = 0; i < 6; i++) {
        if (pinOn[i] < 0.05) continue;
        const p = ctx.project(cam, tops3[i]);
        g.globalAlpha = pinOn[i] * lab;
        const w = g.measureText(PINS[i].label).width;
        g.fillStyle = "rgba(10,10,12,.7)";
        rrect(g, p[0] - w / 2 - 10, p[1] - 40, w + 20, 24, 12);
        g.fill();
        g.fillStyle = "#ffd9d0";
        g.fillText(PINS[i].label, p[0], p[1] - 23);
      }
      g.textAlign = "left";
      g.globalAlpha = 1;
      const c0 = S.k(0, 0.6, 2.2, lin) * (1 - S.k(1, 0, 0.6, lin)),
        c1 = S.k(1, 0.5, 2.0, lin) * (1 - S.k(2, 0, 0.6, lin)),
        c2 = S.k(2, 0.3, 1.8, lin);
      scrim(g, "bottom", c0);
      scrim(g, "left", Math.max(c1, c2) * 0.85);
      eyebrow(g, upsosh.eyebrow, X, 770, c0);
      words(g, upsosh.title, X, 890, { family: FONT.serif, size: 150, ls: -2 }, c0);
      words(g, titleLine, X + 6, 960, { size: 32, weight: 300, color: DIM, stagger: 0.5 }, c0);
      words(g, copy.marketLines[0], X, 330, { family: FONT.serif, size: 72, ls: -1 }, c1);
      words(g, copy.marketLines[1], X, 410, { family: FONT.serif, size: 72, ls: -1 }, S.k(1, 0.8, 2.3, lin) * (1 - S.k(2, 0, 0.6, lin)));
      para(g, upsosh.facts[1], X + 4, 500, 600, { size: 27, weight: 300, color: DIM }, S.k(1, 1.2, 2.6, lin) * (1 - S.k(2, 0, 0.6, lin)));
      eyebrow(g, copy.pricingEyebrow, X, 270, c2);
      words(g, copy.pricingLines[0], X, 370, { family: FONT.serif, size: 80, ls: -1 }, c2);
      words(g, copy.pricingLines[1], X, 460, { family: FONT.serif, size: 80, ls: -1, color: "#ff6a50" }, S.k(2, 0.6, 2.0, lin));
      para(g, upsosh.facts[2], X + 4, 550, 600, { size: 26, weight: 300, color: DIM }, S.k(2, 1.0, 2.4, lin));
      words(g, stackLine, X + 4, 790, { family: FONT.mono, size: 17, weight: 500, color: FAINT, ls: 1 }, S.k(2, 1.6, 2.8, lin));
      // booking card (illustrative); the demo's own card takes over once it is up
      const ck = S.k(2, 0.8, 2.2, out3);
      if (ck > 0 && !upsoshLive.get().mounted) {
        const card = demo.booking;
        const x = 1250,
          y = 300 + (1 - ck) * 30,
          w = 520,
          h = 440;
        g.globalAlpha = ck;
        g.fillStyle = "rgba(13,13,15,.9)";
        rrect(g, x, y, w, h, 22);
        g.fill();
        g.strokeStyle = "rgba(239,233,223,.16)";
        g.lineWidth = 1.2;
        g.stroke();
        font(g, { family: FONT.mono, size: 13, weight: 500, ls: 2.5 });
        g.fillStyle = "#ff8a70";
        g.fillText(card.kicker, x + 36, y + 56);
        demoTag(g, ui.demoLabel, x + w - 36, y + 56, ck, "right");
        g.globalAlpha = ck;
        font(g, { family: FONT.serif, size: 48 });
        g.fillStyle = BONE;
        g.fillText(card.title, x + 34, y + 118);
        font(g, { size: 21, weight: 300 });
        g.fillStyle = DIM;
        g.fillText(card.meta, x + 36, y + 156);
        g.fillStyle = "rgba(239,233,223,.12)";
        g.fillRect(x + 36, y + 190, w - 72, 1);
        font(g, { size: 21 });
        card.rows.forEach((r, i) => {
          const yy = y + 236 + i * 40;
          g.fillStyle = DIM;
          g.fillText(r.label, x + 36, yy);
          g.textAlign = "right";
          g.fillStyle = BONE;
          g.fillText(r.value, x + w - 36, yy);
          g.textAlign = "left";
        });
        const paid = S.k(2, 3.0, 3.4, lin);
        g.fillStyle = paid > 0.5 ? "rgba(239,233,223,.92)" : RED;
        rrect(g, x + 36, y + 332, w - 72, 64, 32);
        g.fill();
        font(g, { size: 23, weight: 500 });
        g.textAlign = "center";
        g.fillStyle = paid > 0.5 ? "#0b0b0c" : "#fff";
        g.fillText(paid > 0.5 ? card.done : card.cta, x + w / 2, y + 372);
        g.textAlign = "left";
        g.globalAlpha = 1;
      }
    },
    dispose() {
      ctx.dispose(scene);
    },
  };
};
