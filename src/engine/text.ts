import { CanvasTexture, LinearFilter } from "three";
import type { Stat } from "@/content";
import { clamp, out3 } from "./math";
import type { Stage } from "./stage";

/* Design tokens as canvas colours (mirror the CSS variables in globals.css). */
export const BONE = "#efe9df";
export const DIM = "rgba(239,233,223,.62)";
export const FAINT = "rgba(239,233,223,.38)";
export const RED = "#ff4a2e";

/**
 * Font families for canvas text. Defaults are the legacy stacks; resolveFonts()
 * swaps in the next/font families from --font-serif/--font-sans/--font-mono.
 */
export const FONT = {
  serif: '"Instrument Serif", Georgia, serif',
  sans: '"Inter Tight", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

export function resolveFonts(): void {
  const cs = getComputedStyle(document.documentElement);
  // Drop next/font's metric-adjusted "... Fallback" family: glyphs missing from the
  // web font (▲, →) must fall through to the same fonts legacy used, at their own size.
  const read = (name: string) =>
    cs
      .getPropertyValue(name)
      .split(",")
      .map((f) => f.trim())
      .filter((f) => f && !/fallback/i.test(f))
      .join(", ");
  const serif = read("--font-serif");
  const sans = read("--font-sans");
  const mono = read("--font-mono");
  if (serif) FONT.serif = `${serif}, Georgia, serif`;
  if (sans) FONT.sans = `${sans}, system-ui, sans-serif`;
  if (mono) FONT.mono = `${mono}, ui-monospace, monospace`;
}

/** Waits for the faces the deck draws with (or 3.5 s, whichever is first), as legacy did. */
export function loadFonts(): Promise<unknown> {
  const faces = [
    `176px ${FONT.serif}`,
    `italic 44px ${FONT.serif}`,
    `300 36px ${FONT.sans}`,
    `500 28px ${FONT.sans}`,
    `500 13px ${FONT.mono}`,
  ];
  return Promise.race([
    Promise.all(faces.map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 3500)),
  ]);
}

/** One 2D canvas per render slot; text is drawn into the frame so transitions carry it. */
export class Layer {
  readonly c: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly tex: CanvasTexture;

  constructor() {
    this.c = document.createElement("canvas");
    const g = this.c.getContext("2d");
    if (!g) throw new Error("2D canvas unavailable");
    this.g = g;
    this.tex = new CanvasTexture(this.c);
    this.tex.generateMipmaps = false;
    this.tex.minFilter = LinearFilter;
  }

  begin(st: Stage): CanvasRenderingContext2D {
    if (this.c.width !== st.W || this.c.height !== st.H) {
      this.c.width = st.W;
      this.c.height = st.H;
      this.tex.dispose();
    }
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, st.W, st.H);
    g.setTransform(st.s * st.DPR, 0, 0, st.s * st.DPR, st.ox * st.DPR, st.oy * st.DPR);
    return g;
  }

  dispose(): void {
    this.tex.dispose();
    this.c.width = this.c.height = 0;
  }
}

/* ---------- canvas text helpers (all in 1920x1080 stage units) ---------- */

export interface TextOpts {
  size: number;
  family?: string;
  weight?: number;
  italic?: boolean;
  ls?: number;
  color?: string;
  stagger?: number;
  rise?: number;
  align?: "left" | "center" | "right";
  alpha?: number;
  lh?: number;
}

export function font(g: CanvasRenderingContext2D, o: TextOpts): void {
  g.font = `${o.italic ? "italic " : ""}${o.weight || 400} ${o.size}px ${o.family || FONT.sans}`;
  if ("letterSpacing" in g) g.letterSpacing = (o.ls || 0) + "px";
  g.textBaseline = "alphabetic";
}

/** Draws a line word by word, each word rising and fading in on a stagger. Returns its width. */
export function words(g: CanvasRenderingContext2D, str: string, x: number, y: number, o: TextOpts, k: number): number {
  if (k <= 0) return 0;
  font(g, o);
  g.fillStyle = o.color || BONE;
  const ws = str.split(" "),
    sp = g.measureText(" ").width,
    wd = ws.map((w) => g.measureText(w).width);
  const total = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = o.align === "center" ? x - total / 2 : o.align === "right" ? x - total : x;
  const n = ws.length,
    st = n > 1 ? (o.stagger ?? 0.45) : 0,
    rise = o.rise ?? o.size * 0.3;
  for (let i = 0; i < n; i++) {
    const a = n > 1 ? (i / (n - 1)) * st : 0;
    const kk = out3(clamp((k - a) / (1 - st)));
    g.globalAlpha = kk * (o.alpha ?? 1);
    g.fillText(ws[i], cx, y + (1 - kk) * rise);
    cx += wd[i] + sp;
  }
  g.globalAlpha = 1;
  return total;
}

export function wrap(g: CanvasRenderingContext2D, str: string, maxW: number, o: TextOpts): string[] {
  font(g, o);
  const out: string[] = [];
  let line = "";
  for (const w of str.split(" ")) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export function para(
  g: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  maxW: number,
  o: TextOpts,
  k: number,
): number {
  const ls = wrap(g, str, maxW, o),
    lh = o.size * (o.lh || 1.42);
  ls.forEach((l, i) => words(g, l, x, y + i * lh, { ...o, stagger: 0.3 }, clamp(k * (1 + 0.35 * (ls.length - 1)) - i * 0.35)));
  return ls.length * lh;
}

/** Darkening gradient behind a text column, so text never sits on the subject unaided. */
export function scrim(g: CanvasRenderingContext2D, side: "left" | "right" | "bottom", a: number): void {
  if (a <= 0) return;
  const W = g.canvas.width,
    H = g.canvas.height;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  let gr: CanvasGradient;
  if (side === "left") gr = g.createLinearGradient(0, 0, W * 0.62, 0);
  else if (side === "right") gr = g.createLinearGradient(W, 0, W * 0.38, 0);
  else gr = g.createLinearGradient(0, H, 0, H * 0.45);
  gr.addColorStop(0, `rgba(3,3,4,${0.78 * a})`);
  gr.addColorStop(1, "rgba(3,3,4,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.restore();
}

export function rrect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

export function eyebrow(
  g: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  k: number,
  col: string = FAINT,
  align?: TextOpts["align"],
): void {
  words(g, str, x, y, { family: FONT.mono, size: 16, weight: 500, ls: 2.5, color: col, stagger: 0.2, rise: 6, align }, k);
}

/** A column of big serif values, each with a small caption under it. */
export function stack(g: CanvasRenderingContext2D, rows: readonly Stat[], x: number, y: number, k: number, gap = 112): void {
  rows.forEach((r, i) => {
    const kk = clamp(k * 1.6 - i * 0.18);
    const yy = y + i * gap;
    words(g, r.value, x, yy, { family: FONT.serif, size: 58, ls: -0.5, rise: 12 }, kk);
    words(g, r.label, x + 2, yy + 34, { size: 21, color: FAINT, rise: 8 }, kk);
  });
}

/**
 * Small outlined DEMO tag for illustrative values (CLAUDE.md: Facts).
 * (x, y) is the text baseline; align picks which edge x refers to. Returns its width.
 */
export function demoTag(
  g: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  a: number,
  align: "left" | "center" | "right" = "left",
  color = "rgba(239,233,223,.55)",
): number {
  if (a <= 0) return 0;
  g.save();
  font(g, { family: FONT.mono, size: 11, weight: 500, ls: 2 });
  const w = g.measureText(label).width + 14;
  const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  g.globalAlpha = a;
  g.strokeStyle = color;
  g.lineWidth = 1;
  rrect(g, left, y - 13, w, 18, 4);
  g.stroke();
  g.fillStyle = color;
  g.textAlign = "left";
  g.fillText(label, left + 8, y);
  g.restore();
  return w;
}
