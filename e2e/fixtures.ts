import { test as base, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export const SHOTS = join(__dirname, "..", "qa", "shots");
mkdirSync(SHOTS, { recursive: true });

/** The three contact links the film and the text version must carry. */
export const CONTACT = {
  email: "mailto:parrvcodes@gmail.com",
  linkedin: "https://www.linkedin.com/in/parrv-luthra-73372b322",
  github: "https://github.com/ParrvLuthra22",
} as const;

/** Chapter indices in the film. */
export const CH = { intro: 0, drishti: 1, vantage: 2, vesper: 3, agents: 4, upsosh: 5, experience: 6, wall: 7, contact: 8 } as const;

/**
 * Every test fails on a console error or an uncaught page error, in any page it opens.
 * `errors` is collected per test and checked after the test body.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      const watch = (p: Page) => {
        p.on("console", (m) => {
          if (m.type() === "error") errors.push(`console: ${m.text()}`);
        });
        p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      };
      context.pages().forEach(watch);
      context.on("page", watch);
      await use(errors);
      expect(errors, "console and page errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/**
 * Opens the film with the debug hook. `film=1` keeps it on the film: under SwiftShader the
 * Intro's speed check would otherwise (correctly) fall back to the text version.
 */
export async function openFilm(page: Page, hash = ""): Promise<void> {
  await page.goto(`/?debug=1&film=1${hash}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !!window.__deck && document.documentElement.dataset.mode === "film", null, { timeout: 60_000 });
  // fonts in, loading screen gone
  await page.waitForTimeout(1500);
}

export interface Timeline {
  total: number;
  rests: readonly number[];
  firstRest: readonly number[];
}

export function timeline(page: Page): Promise<Timeline> {
  return page.evaluate(() => {
    const d = window.__deck;
    if (!d) throw new Error("__deck missing");
    return { total: d.timeline.total, rests: [...d.timeline.rests], firstRest: [...d.timeline.firstRest] };
  });
}

/** The rest points (one per beat) of chapter `ch`. */
export function chapterRests(tl: Timeline, ch: number): number[] {
  const end = ch + 1 < tl.firstRest.length ? tl.firstRest[ch + 1] : Infinity;
  return tl.rests.filter((T) => T >= tl.firstRest[ch] && T < end);
}

/** Scroll mode: jump to film time T, then wait for its scene to be built and the shot to settle. */
export async function seek(page: Page, T: number, settle = 1500): Promise<void> {
  await page.evaluate((t) => window.__deck?.seek(t), T);
  await page.waitForFunction(() => {
    const d = window.__deck;
    return !!d && d.built.includes(d.state.cur) && !d.state.trans;
  }, null, { timeout: 30_000 });
  await page.waitForTimeout(settle);
}

export const filmT = (page: Page): Promise<number> => page.evaluate(() => window.__deck?.T ?? NaN);
