import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { SHOTS, expect, test } from "./fixtures";
import { captureBeat, openManual, sampleBt, scenes, shotName } from "./deck";

/** 1. Every scene and beat renders, with no console or page error; each is saved to qa/shots/film/. */
test("every scene and beat renders without errors", async ({ browser, baseURL }) => {
  test.setTimeout(15 * 60_000); // 32 beats rendered in software
  const errors: string[] = [];
  const page = await openManual(browser, `${baseURL}/?debug=1&film=1`, errors, "film");
  const list = await scenes(page);
  expect(list.map((s) => s.key)).toEqual(["intro", "drishti", "vantage", "vesper", "agents", "upsosh", "experience", "wall", "contact"]);
  const dir = join(SHOTS, "film");
  await mkdir(dir, { recursive: true });
  for (const [i, s] of list.entries()) {
    for (const [beat, b] of s.beats.entries()) {
      const png = await captureBeat(page, i, beat, sampleBt(b));
      await writeFile(join(dir, shotName(i, s.key, beat)), png);
      const st = await page.evaluate(() => window.__deck?.state);
      expect(st, `${s.key} beat ${beat}`).toMatchObject({ cur: i, beat });
    }
  }
  expect(errors).toEqual([]);
  await page.context().close();
});
