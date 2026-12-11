import type { Browser, Page } from "@playwright/test";

export interface SceneInfo {
  key: string;
  beats: { dur: number; hold: number }[];
}

/** A point in the beat's hold, once its animation has settled (as scripts/parity.ts). */
export const sampleBt = (b: { dur: number; hold: number }): number => b.dur + 0.5 * Math.min(b.hold, 3);

export const shotName = (i: number, key: string, beat: number): string => `${String(i).padStart(2, "0")}-${key}-b${beat}.png`;

export function scenes(page: Page): Promise<SceneInfo[]> {
  return page.evaluate(() => (window.__deck?.scenes ?? []).map((s) => ({ key: s.key, beats: s.beats.map((b) => ({ dur: b.dur, hold: b.hold })) })));
}

/** Opens a deck (legacy or new) at 1600x900 under manual stepping: the film only moves on step(). */
export async function openManual(browser: Browser, url: string, errors: string[], label: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${label} console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`${label} pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !!window.__deck, null, { timeout: 60_000 });
  // Both decks tilt the camera toward the pointer. Headless Chromium sometimes sends a synthetic
  // pointermove from (0,0), which swings the camera to the corner in one deck and not the other;
  // parking the pointer at the centre pins the parallax at zero in both, before the real-time run.
  await page.mouse.move(800, 450);
  await page.waitForTimeout(3000); // fonts in, loading screen gone
  // The pointer is eased only inside rendered frames (min(1, dt * 2.5) per frame, dt capped at 0.05
  // in the live loop), so on a slow runner a stray event is still decaying after any fixed wait.
  // One manual step of dt >= 0.4 snaps it to the parked position.
  await page.evaluate(() => {
    const d = window.__deck;
    if (!d) return;
    d.manual = true;
    d.go(0, 0, 0);
    d.step(0.5);
  });
  return page;
}

/** Drives a deck to (scene, beat, bt) with __deck.go and __deck.step, and screenshots it. */
export async function captureBeat(page: Page, scene: number, beat: number, bt: number): Promise<Buffer> {
  // the new deck builds scenes on demand: step until this one is built (legacy has no `built`)
  await page.evaluate(async (i) => {
    const d = window.__deck;
    if (!d?.built) return;
    d.go(i, 0, 0);
    for (let k = 0; k < 400 && !d.built.includes(i); k++) {
      d.step(1 / 60);
      await new Promise((r) => setTimeout(r, 25));
    }
    if (!d.built.includes(i)) throw new Error(`scene ${i} never built`);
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
  // DOM chrome (the Open project pill, demo docks) fades in real time, 0.5 s; the canvas is
  // frozen between steps, so waiting lets a pill from the previous scene finish leaving
  await page.waitForTimeout(700);
  return page.screenshot({ type: "png" });
}
