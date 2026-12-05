import { CH, expect, filmT, openFilm, seek, test, timeline } from "./fixtures";

/** 3a. Scroll mode end to end: the whole film forwards and back with the wheel. */
test("scroll mode plays the film forwards and back", async ({ page }) => {
  test.setTimeout(15 * 60_000); // the whole 190 s film, twice, at SwiftShader's frame rate
  await openFilm(page);
  const tl = await timeline(page);
  expect(await page.evaluate(() => window.__deck?.mode)).toBe("scroll");
  expect(await filmT(page)).toBe(0);
  // record T and the chapter every frame
  await page.evaluate(() => {
    const w = window as unknown as { __rec: { T: number; cur: number }[] };
    w.__rec = [];
    const f = () => {
      const d = window.__deck;
      if (d) w.__rec.push({ T: d.T, cur: d.state.cur });
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const take = () => page.evaluate(() => (window as unknown as { __rec: { T: number; cur: number }[] }).__rec.splice(0));
  await page.mouse.move(700, 400);
  const wheelTo = async (dir: 1 | -1) => {
    for (let k = 0; k < 600; k++) {
      await page.mouse.wheel(0, dir * 600);
      await page.waitForTimeout(50);
      const T = await filmT(page);
      if (dir > 0 ? T >= tl.total - 0.01 : T <= 0.001) break;
    }
    await page.waitForTimeout(1500);
  };

  await wheelTo(1);
  const fwd = await take();
  expect(fwd.every((r, i) => i === 0 || r.T >= fwd[i - 1].T - 1e-6), "forward: T never decreases").toBe(true);
  expect(new Set(fwd.map((r) => r.cur)).size, "forward: every chapter visited").toBe(9);
  expect(await filmT(page)).toBeCloseTo(tl.total, 1);
  await expect(page.getByRole("button", { name: "Watch again" })).toBeVisible();
  expect(new URL(page.url()).hash).toBe("#contact");

  await wheelTo(-1);
  const back = await take();
  expect(back.every((r, i) => i === 0 || r.T <= back[i - 1].T + 1e-6), "backward: T never increases").toBe(true);
  expect(await filmT(page)).toBeLessThan(0.01);
  expect(new URL(page.url()).hash).toBe("");
});

test("keys, Space and the Scroll / Play switch", async ({ page }) => {
  await openFilm(page);
  const tl = await timeline(page);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => filmT(page)).toBeCloseTo(tl.rests[1], 1);
  await page.keyboard.press("5");
  await expect.poll(() => page.evaluate(() => window.__deck?.state.cur)).toBe(CH.agents);
  await expect(page).toHaveURL(/#agents$/);
  await page.keyboard.press("Space");
  await expect.poll(() => page.evaluate(() => window.__deck?.mode)).toBe("play");
  // Play advances the film (by frame time: slower on a starved machine, so poll rather than sample once)
  const T0 = await filmT(page);
  await expect.poll(() => filmT(page), { timeout: 30_000 }).toBeGreaterThan(T0 + 0.5);
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.__deck?.mode)).toBe("scroll");
});

/** 3b. Hash deep links: a cold load lands on the chapter, a hash change scrolls there. */
test("hash deep links", async ({ page }) => {
  await openFilm(page, "#vantage");
  const tl = await timeline(page);
  await expect.poll(() => page.evaluate(() => window.__deck?.state.cur)).toBe(CH.vantage);
  expect(await filmT(page)).toBeCloseTo(tl.firstRest[CH.vantage], 1);
  await page.evaluate(() => {
    location.hash = "#wall";
  });
  await expect.poll(() => page.evaluate(() => window.__deck?.state.cur), { timeout: 20_000 }).toBe(CH.wall);
  // a seek lands on a chapter too
  await seek(page, tl.firstRest[CH.drishti]);
  await expect(page).toHaveURL(/#drishti$/);
});

/** 3c. The chapter bar: one button per chapter, each jumps there. */
test("chapter bar", async ({ page }) => {
  await openFilm(page);
  const bar = page.getByRole("button", { name: /^Go to / });
  await expect(bar).toHaveCount(9);
  for (const [name, ch] of [["Vantage", CH.vantage], ["upSosh", CH.upsosh], ["Contact", CH.contact]] as const) {
    await page.getByRole("button", { name: new RegExp(`^Go to ${name}`, "i") }).click();
    await expect.poll(() => page.evaluate(() => window.__deck?.state.cur), { timeout: 20_000 }).toBe(ch);
  }
  await expect(page).toHaveURL(/#contact$/);
});
