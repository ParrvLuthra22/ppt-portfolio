import { CH, chapterRests, expect, filmT, openFilm, seek, test, timeline } from "./fixtures";

/**
 * 3d. Explore mode in every scene that has it (the Intro and Experience don't): E enters,
 * the film holds, Tab cycles hotspots, Enter opens a card, Esc returns to the film.
 * The beat is one where the scene's hotspots are up.
 */
const SCENES: [string, number, number][] = [
  ["drishti", CH.drishti, 0],
  ["vantage", CH.vantage, 0],
  ["vesper", CH.vesper, 0],
  ["agents", CH.agents, 1],
  ["upsosh", CH.upsosh, 1],
  ["wall", CH.wall, 0],
  ["contact", CH.contact, 0],
];

for (const [key, ch, beat] of SCENES) {
  test(`Explore hotspots: ${key}`, async ({ page }) => {
    await openFilm(page, `#${key}`);
    await seek(page, chapterRests(await timeline(page), ch)[beat]);
    const toggle = page.getByRole("button", { name: /^(Explore|Back to film)$/ });
    await expect(toggle).toHaveText("Explore");
    const T0 = await filmT(page);
    await page.keyboard.press("e");
    await expect(toggle).toHaveText("Back to film");
    // orbit and zoom move the camera, not the film
    await page.mouse.move(500, 400);
    await page.mouse.down();
    await page.mouse.move(700, 330, { steps: 8 });
    await page.mouse.up();
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(600);
    expect(await filmT(page)).toBeCloseTo(T0, 4);
    // keyboard hotspots, announced in the Explore live region
    const live = page.locator("[aria-live=polite]:not([role=status])");
    await page.keyboard.press("Tab");
    await expect(live).not.toHaveText("");
    const first = await live.textContent();
    await page.keyboard.press("Tab");
    await expect(live).not.toHaveText(first ?? "");
    await page.keyboard.press("Enter");
    const card = page.locator("[role=dialog]:not([aria-modal])");
    await expect(card).toBeVisible();
    await expect(card.locator("h2")).not.toHaveText("");
    const box = await card.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 1400, "card on screen").toBe(true);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveText("Explore", { timeout: 10_000 });
    await expect(card).toBeHidden();
  });
}

test("no Explore on the Intro or Experience", async ({ page }) => {
  await openFilm(page);
  const toggle = page.getByRole("button", { name: /^(Explore|Back to film)$/ });
  await expect(toggle).toHaveCount(0);
  await seek(page, (await timeline(page)).firstRest[CH.experience]);
  await expect(toggle).toHaveCount(0);
});
