/**
 * Visual parity: legacy/index.html vs the Next.js deck, beat by beat.
 *
 *   pnpm qa:parity                       # builds, then runs this script
 *   PARITY_ONLY=4,8 pnpm exec tsx scripts/parity.ts   # some scenes, no build
 *
 * Serves legacy/ from an in-process static server, starts `next start`,
 * drives both decks to the same __deck.go(scene, beat, bt) point with manual
 * stepping, screenshots both at 1600x900 in Chromium (SwiftShader), and
 * writes legacy | new side by side to qa/parity/, plus report.md.
 *
 * Film grain is seeded by each page's wall clock, so every pixel can differ
 * by a few levels; "visible" counts pixels off by more than 24/255.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright";

const ROOT = resolve(__dirname, "..");
const OUT = join(ROOT, "qa", "parity");
const LEGACY_PORT = 4310;
const NEW_PORT = 4311;
const W = 1600;
const H = 900;
const VISIBLE = 24;

interface Beat {
  dur: number;
  hold: number;
}
interface SceneInfo {
  key: string;
  beats: Beat[];
}
interface Row {
  file: string;
  scene: number;
  key: string;
  beat: number;
  bt: number;
  visiblePct: number;
  meanDiff: number;
}

function serveLegacy(): Promise<Server> {
  const dir = join(ROOT, "legacy");
  const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]));
    const file = join(dir, path === "/" ? "index.html" : path);
    if (!file.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(LEGACY_PORT, () => ok(server)));
}

async function waitFor(url: string, ms = 60000): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`timed out waiting for ${url}`);
}

function startNext(): ChildProcess {
  return spawn(join(ROOT, "node_modules", ".bin", "next"), ["start", "-p", String(NEW_PORT)], { cwd: ROOT, stdio: "ignore" });
}

async function openDeck(browser: Browser, url: string, errors: string[], label: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${label}: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !!window.__deck, null, { timeout: 60000 });
  await page.waitForTimeout(3000); // fonts in, loading screen gone
  await page.evaluate(() => {
    if (window.__deck) window.__deck.manual = true;
  });
  return page;
}

async function capture(page: Page, scene: number, beat: number, bt: number): Promise<Buffer> {
  // the new deck loads scenes on demand: wait until this one is built (legacy has no `built`)
  await page.evaluate(async (i) => {
    const d = window.__deck;
    if (!d?.built) return;
    d.go(i, 0, 0);
    for (let k = 0; k < 200 && !d.built.includes(i); k++) {
      d.step(1 / 60);
      await new Promise((r) => setTimeout(r, 25));
    }
  }, scene);
  await page.evaluate(
    ([i, b, t]) => {
      const d = window.__deck;
      if (!d) throw new Error("__deck missing");
      d.go(i, b, t);
      for (let k = 0; k < 3; k++) d.step(1 / 60);
    },
    [scene, beat, bt] as const,
  );
  return page.screenshot({ type: "png" });
}

/** Composes legacy | new with captions in a page, and measures the difference there. */
async function compose(page: Page, a: Buffer, b: Buffer, title: string): Promise<{ png: Buffer; visiblePct: number; meanDiff: number }> {
  const src = (buf: Buffer) => `data:image/png;base64,${buf.toString("base64")}`;
  await page.setViewportSize({ width: W * 2 + 24, height: H + 56 });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#111;color:#ddd;font:14px ui-monospace,monospace">
    <div style="display:flex;gap:24px;padding:0;height:56px;align-items:center">
      <div style="width:${W}px;padding-left:12px">LEGACY · ${title}</div><div style="width:${W}px">NEW · ${title}</div></div>
    <div style="display:flex;gap:24px"><img id="a" src="${src(a)}" width="${W}" height="${H}"><img id="b" src="${src(b)}" width="${W}" height="${H}"></div>
  </body></html>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  const stats = await page.evaluate(
    ([w, h, vis]) => {
      // No named inner functions here: tsx's esbuild wraps them in a __name()
      // helper that doesn't exist in the page.
      const px: Uint8ClampedArray[] = [];
      for (const id of ["a", "b"]) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        const img = document.getElementById(id);
        if (!g || !(img instanceof HTMLImageElement)) throw new Error("compose failed");
        g.drawImage(img, 0, 0);
        px.push(g.getImageData(0, 0, w, h).data);
      }
      const [pa, pb] = px;
      let over = 0,
        sum = 0;
      for (let p = 0; p < pa.length; p += 4) {
        const m = Math.max(Math.abs(pa[p] - pb[p]), Math.abs(pa[p + 1] - pb[p + 1]), Math.abs(pa[p + 2] - pb[p + 2]));
        sum += m;
        if (m > vis) over++;
      }
      const n = w * h;
      return { visiblePct: (over / n) * 100, meanDiff: sum / n };
    },
    [W, H, VISIBLE] as const,
  );
  const png = await page.screenshot({ type: "png", fullPage: true });
  return { png, ...stats };
}

/** A point in the beat's hold, once its animation has settled. */
const sampleBt = (b: Beat): number => b.dur + 0.5 * Math.min(b.hold, 3);

async function main(): Promise<void> {
  await mkdir(OUT, { recursive: true });
  const only = process.env.PARITY_ONLY?.split(",").map(Number);
  const legacy = await serveLegacy();
  const next = startNext();
  const errors: string[] = [];
  let browser: Browser | null = null;
  try {
    await waitFor(`http://localhost:${NEW_PORT}/`);
    browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const L = await openDeck(browser, `http://localhost:${LEGACY_PORT}/index.html`, errors, "legacy");
    const N = await openDeck(browser, `http://localhost:${NEW_PORT}/?debug=1&film=1`, errors, "new");
    const scenes = await N.evaluate(() => (window.__deck?.scenes ?? []).map((s) => ({ key: s.key, beats: s.beats.map((b) => ({ dur: b.dur, hold: b.hold })) })));
    const composer = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
    const rows: Row[] = [];
    for (const [i, s] of (scenes as SceneInfo[]).entries()) {
      if (only && !only.includes(i)) continue;
      for (const [beat, b] of s.beats.entries()) {
        const bt = sampleBt(b);
        const a = await capture(L, i, beat, bt);
        const n = await capture(N, i, beat, bt);
        const title = `scene ${i} ${s.key} · beat ${beat} · bt ${bt.toFixed(2)}`;
        const { png, visiblePct, meanDiff } = await compose(composer, a, n, title);
        const file = `${String(i).padStart(2, "0")}-${s.key}-b${beat}.png`;
        await writeFile(join(OUT, file), png);
        rows.push({ file, scene: i, key: s.key, beat, bt, visiblePct, meanDiff });
        console.log(`${file.padEnd(26)} visible ${visiblePct.toFixed(3)}%  mean ${meanDiff.toFixed(2)}`);
      }
    }
    const report = [
      `# Visual parity: legacy vs new`,
      ``,
      `${W}x${H}, Chromium + SwiftShader. "Visible" = pixels differing by more than ${VISIBLE}/255 in any channel.`,
      ``,
      `| file | scene | beat | bt | visible % | mean diff |`,
      `|---|---|---|---|---|---|`,
      ...rows.map((r) => `| ${r.file} | ${r.key} | ${r.beat} | ${r.bt.toFixed(2)} | ${r.visiblePct.toFixed(3)} | ${r.meanDiff.toFixed(2)} |`),
      ``,
      `Expected differences: the Scroll / Play switch (bottom-left) and its hint are not in legacy (~0.1% everywhere),`,
      `nor is the Explore button (top-right, ~0.05% more on every scene that has it),`,
      `nor the "Open project" pill on the last beat of each project scene.`,
      `Vesper's amp/listen/warn and Experience's travel are computed from time rather than integrated per frame, so after`,
      `a cold go() they show the settled state autoplay reaches (Vesper beats 2-4 orange, Experience streak offsets), where`,
      `legacy shows whatever its smoothers had accumulated.`,
      ``,
      `Console errors: ${errors.length ? "\n\n" + errors.map((e) => `- ${e}`).join("\n") : "none"}`,
      ``,
    ].join("\n");
    await writeFile(join(OUT, "report.md"), report);
    console.log(`\n${rows.length} beats -> ${OUT}`);
    console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "console errors: none");
  } finally {
    await browser?.close();
    next.kill();
    legacy.close();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
