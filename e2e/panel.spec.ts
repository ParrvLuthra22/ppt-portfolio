import { CH, chapterRests, expect, filmT, openFilm, seek, test, timeline } from "./fixtures";

/** 3e. Project panels: open and close with the URL in sync, Back / Forward, backdrop, Next project. */
test("panel opens and closes with the URL in sync", async ({ page }) => {
  await openFilm(page, "#vantage");
  const tl = await timeline(page);
  const last = chapterRests(tl, CH.vantage).at(-1) ?? NaN;
  await seek(page, last);
  const pill = page.getByRole("button", { name: "Open project", exact: true });
  await expect(pill).toBeVisible();
  const T0 = await filmT(page);
  const dlg = page.locator("[aria-modal=true]:visible");

  // O opens it
  await page.keyboard.press("o");
  await expect(page).toHaveURL(/\/work\/vantage$/);
  await expect(dlg).toBeVisible();
  await expect(page).toHaveTitle("Vantage — Parrv Luthra");
  expect(await page.evaluate(() => !!document.activeElement?.closest("[aria-modal=true]")), "focus in the panel").toBe(true);
  // the film holds while it's open
  await page.mouse.move(300, 400);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(800);
  expect(await filmT(page)).toBeCloseTo(T0, 4);
  // focus is trapped
  for (let k = 0; k < 12; k++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("[aria-modal=true]"))).toBe(true);
  }
  // Esc closes: URL back, focus back on the pill
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(/\/\?debug=1&film=1#vantage$/);
  await expect(page).not.toHaveTitle("Vantage — Parrv Luthra");
  await expect(pill).toBeFocused();

  // Next project swaps the panel; Back closes it, Forward reopens it
  await pill.click();
  await expect(dlg).toBeVisible();
  await dlg.getByRole("link", { name: /Next project/ }).click();
  await expect(page).toHaveURL(/\/work\/vesper$/);
  await expect(dlg.locator("h2:visible")).toHaveText("Vesper");
  // Next project replaces the history entry, so one Back returns to the film
  await page.goBack();
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(/#vantage$/);
  await page.goForward();
  await expect(dlg).toBeVisible();
  await page.goBack();
  await expect(dlg).toBeHidden();

  // a click on the dimmed scene closes it
  await pill.click();
  await expect(dlg).toBeVisible();
  await page.mouse.click(200, 400);
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(/#vantage$/);
  expect(await filmT(page)).toBeCloseTo(T0, 1);
});

/** Shared chapters: the pill's target follows the beat; O opens whatever it points to. */
const SHARED: [string, number, (string | null)[]][] = [
  ["vesper", CH.vesper, ["Vesper", "Vesper", "Vesper", "Vesper", "Friday"]],
  ["agents", CH.agents, [null, "MMAS", "Anvil"]],
];
for (const [key, ch, want] of SHARED) {
  test(`pill follows the beat: ${key}`, async ({ page }) => {
    await openFilm(page, `#${key}`);
    const rests = chapterRests(await timeline(page), ch);
    expect(rests).toHaveLength(want.length);
    const pill = page.locator("button[data-pill]");
    for (const [i, title] of want.entries()) {
      await seek(page, rests[i], 3500);
      if (!title) {
        await expect(pill).toBeHidden();
        continue;
      }
      await expect(pill).toBeVisible();
      await expect(pill).toHaveAccessibleName(`Open ${title}`);
      await page.keyboard.press("o");
      await expect(page).toHaveURL(new RegExp(`/work/${title.toLowerCase()}$`));
      await page.keyboard.press("Escape");
      await expect(page).toHaveURL(new RegExp(`#${key}$`));
    }
  });
}

test("a direct visit to /work/<slug> is a standalone page", async ({ page }) => {
  await page.goto("/work/drishti", { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toHaveText("Drishti");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[aria-modal=true]:visible")).toHaveCount(0);
});

test("the Vantage install command is on its page and panel, and copies", async ({ page, context }) => {
  const command = 'pip install "git+https://github.com/ParrvLuthra22/vantage.git#subdirectory=packages/sdk"';
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copy = page.getByRole("button", { name: "Copy the install command" });
  const check = async () => {
    await expect(page.locator("code:visible")).toHaveText(command);
    await page.evaluate(() => navigator.clipboard.writeText(""));
    await copy.click();
    await expect(copy).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
  };
  await page.goto("/work/vantage", { waitUntil: "networkidle" });
  await check();
  await openFilm(page, "#vantage");
  await seek(page, chapterRests(await timeline(page), CH.vantage).at(-1) ?? NaN);
  await page.keyboard.press("o");
  await expect(page.locator("[aria-modal=true]:visible")).toBeVisible();
  await check();
});
