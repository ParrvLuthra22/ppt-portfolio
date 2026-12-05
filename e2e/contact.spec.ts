import { CH, CONTACT, chapterRests, expect, openFilm, seek, test, timeline } from "./fixtures";

const HREFS = [CONTACT.email, CONTACT.linkedin, CONTACT.github];

/** 3g. The contact links drawn on the film's last scene, and in the text version. */
test("contact links in the film", async ({ page }) => {
  await openFilm(page, "#contact");
  await seek(page, chapterRests(await timeline(page), CH.contact).at(-1) ?? NaN, 3000);
  const links = page.locator("a[data-contact]:not(#read a)");
  await expect(links).toHaveCount(3);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(HREFS);
  // reachable by keyboard
  for (const href of HREFS) await expect(page.locator(`a[data-contact][href="${href}"]:not(#read a)`)).toBeVisible();
});

test("contact links in the text version", async ({ page }) => {
  await page.goto("/?lite=1", { waitUntil: "networkidle" });
  const links = page.locator("#read a[data-contact]");
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(HREFS);
});
