import { CH, chapterRests, expect, filmT, openFilm, seek, test, timeline } from "./fixtures";

/** 3f. Each mini-demo's happy path, keyboard first. Every value they show is DEMO-labelled. */

test("Vesper: ask, then approve the Guardian", async ({ page }) => {
  await openFilm(page, "#vesper");
  await seek(page, chapterRests(await timeline(page), CH.vesper).at(-1) ?? NaN, 3000);
  const dock = page.locator("[data-demo=vesper]");
  await expect(dock).toBeVisible();
  await expect(dock.getByText("DEMO", { exact: true })).toBeVisible();
  const T0 = await filmT(page);
  await page.keyboard.press("d");
  await expect(dock.locator("input")).toBeFocused();
  await page.keyboard.type("open safari");
  await page.keyboard.press("Enter");
  await expect(dock).toContainText("Opening Safari. (Demo: nothing was opened.)", { timeout: 10_000 });
  expect(await filmT(page), "typing did not move the film").toBeCloseTo(T0, 4);
  await page.keyboard.type("please clear my downloads");
  await page.keyboard.press("Enter");
  await expect(dock.getByText(/^GUARDIAN/)).toContainText("delete 214 files in ~/Downloads");
  await expect(dock.getByRole("button", { name: "Approve" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dock).toContainText("Done. (Demo: nothing was deleted.)", { timeout: 10_000 });
  await expect(dock.getByText(/^GUARDIAN/)).toHaveCount(0);
});

test("Vantage: scrub, inspect a span, replay with the fix", async ({ page }) => {
  await openFilm(page, "#vantage");
  await seek(page, chapterRests(await timeline(page), CH.vantage).at(-1) ?? NaN, 2500);
  const dock = page.locator("[data-demo=vantage]");
  await expect(dock).toBeVisible();
  await expect(dock.getByText("DEMO", { exact: true }).first()).toBeVisible();
  await page.keyboard.press("d");
  const range = dock.locator("input[type=range]");
  await expect(range).toBeFocused();
  await page.keyboard.press("Home");
  for (let k = 0; k < 60; k++) await page.keyboard.press("ArrowRight");
  await expect(range).toHaveValue("6");
  await page.keyboard.press("Enter");
  const card = page.locator('section[aria-label^="tool"], section[aria-label^="llm"]');
  await expect(card.locator("h3")).toHaveText("tool · fetch_url");
  await expect(card).toContainText("2,800 ms");
  await expect(card).toContainText('"error": "TimeoutError"');
  await dock.getByRole("button", { name: "Replay with fix" }).click();
  const evalCard = page.locator('section[aria-label^="EVAL"]');
  await expect(evalCard).toContainText("RUN 0413", { timeout: 15_000 });
  await expect(evalCard).toContainText("9.0 s");
  await expect(range).toHaveAttribute("max", "9");
});

test("upSosh: pick guests, pay, booked", async ({ page }) => {
  await openFilm(page, "#upsosh");
  await seek(page, chapterRests(await timeline(page), CH.upsosh).at(-1) ?? NaN, 2500);
  const dock = page.locator("[data-demo=upsosh]");
  await expect(dock).toBeVisible();
  await expect(dock.getByText("DEMO", { exact: true }).first()).toBeVisible();
  await expect(dock).toContainText("₹25, flat per booking");
  await page.keyboard.press("d");
  for (let k = 0; k < 3; k++) await page.keyboard.press("ArrowRight");
  await expect(dock).toContainText("4 guests");
  await dock.getByRole("button", { name: "Pay with Razorpay" }).click();
  const sheet = dock.locator("[role=dialog]");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("DEMO", { exact: true })).toBeVisible();
  await expect(sheet.locator("input[type=text],input[inputmode],input[autocomplete^=cc]"), "no card fields").toHaveCount(0);
  await sheet.getByRole("button", { name: "Pay ₹25" }).click();
  await expect(dock).toContainText("Booked. See you Sunday.", { timeout: 10_000 });
  await dock.getByRole("button", { name: "Book again" }).click();
  await expect(dock.getByRole("button", { name: "Pay with Razorpay" })).toBeVisible();
});
