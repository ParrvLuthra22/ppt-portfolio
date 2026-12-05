import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { SHOTS, expect, test } from "./fixtures";
import { captureBeat, openManual, sampleBt, scenes, shotName } from "./deck";

const LEGACY = "http://localhost:4310/index.html";

/**
 * pixelmatch's per-pixel threshold (0..1, YIQ distance). 0.1 is its default and ignores
 * film grain, which is seeded by each page's wall clock and moves every pixel by a few levels.
 * includeAA: false skips pixels pixelmatch detects as anti-aliasing, so font edges don't count.
 */
const THRESHOLD = 0.1;

/**
 * Per-beat ceiling on differing pixels. The new deck adds chrome legacy doesn't have (the
 * Scroll / Play switch, the Explore button, the Open project pill, the Vesper demo dock), so a
 * beat is never 0%. Anything above this means a scene really drew something different.
 * Measured worst on 2026-12-05 is in qa/report.md.
 */
const MAX_PCT = 5;

interface Row {
  file: string;
  key: string;
  beat: number;
  pct: number;
}

/** 2. Each beat against legacy/index.html at the same (scene, beat, bt); reports the five worst. */
test("matches legacy beat by beat", async ({ browser, baseURL }, info) => {
  test.setTimeout(20 * 60_000); // 64 renders (both decks) in software
  const errors: string[] = [];
  const L = await openManual(browser, LEGACY, errors, "legacy");
  const N = await openManual(browser, `${baseURL}/?debug=1&film=1`, errors, "new");
  const dir = join(SHOTS, "parity");
  await mkdir(dir, { recursive: true });
  const rows: Row[] = [];
  const diffs = new Map<string, Buffer>();
  for (const [i, s] of (await scenes(N)).entries()) {
    for (const [beat, b] of s.beats.entries()) {
      const bt = sampleBt(b);
      const a = PNG.sync.read(await captureBeat(L, i, beat, bt));
      const n = PNG.sync.read(await captureBeat(N, i, beat, bt));
      const { width: w, height: h } = a;
      const out = new PNG({ width: w, height: h });
      const px = pixelmatch(a.data, n.data, out.data, w, h, { threshold: THRESHOLD, includeAA: false, alpha: 0.2 });
      const file = shotName(i, s.key, beat);
      // legacy | new | diff, side by side
      const trip = new PNG({ width: w * 3, height: h });
      for (const [k, img] of [a, n, out].entries()) PNG.bitblt(img, trip, 0, 0, w, h, k * w, 0);
      diffs.set(file, PNG.sync.write(trip));
      rows.push({ file, key: s.key, beat, pct: (px / (w * h)) * 100 });
    }
  }
  rows.sort((x, y) => y.pct - x.pct);
  const worst = rows.slice(0, 5);
  for (const r of worst) await writeFile(join(dir, `worst-${r.file}`), diffs.get(r.file) as Buffer);
  const table = [
    `| beat | differing pixels |`,
    `|---|---|`,
    ...rows.map((r) => `| ${r.file} | ${r.pct.toFixed(3)} % |`),
  ].join("\n");
  await writeFile(join(dir, "parity.md"), `# Parity (pixelmatch threshold ${THRESHOLD}, AA ignored)\n\nFive worst: ${worst.map((r) => r.file).join(", ")}\n\n${table}\n`);
  await writeFile(join(dir, "parity.json"), JSON.stringify(rows, null, 2));
  info.annotations.push({ type: "five worst", description: worst.map((r) => `${r.file} ${r.pct.toFixed(2)}%`).join("; ") });
  console.log("five worst parity differences:\n" + worst.map((r) => `  ${r.file.padEnd(24)} ${r.pct.toFixed(3)} %`).join("\n"));
  expect(rows.length).toBeGreaterThan(30);
  expect(errors).toEqual([]);
  for (const r of rows) expect(r.pct, `${r.file} differs from legacy`).toBeLessThan(MAX_PCT);
  await L.context().close();
  await N.context().close();
});
