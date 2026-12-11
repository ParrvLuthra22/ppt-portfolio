import { contact, profile, projectList } from "@/content";
import { CONTACT, expect, test } from "./fixtures";

/** 4. With JavaScript off, the text version and every project page are complete. */
test.use({ javaScriptEnabled: false });

test("/?lite=1 without JavaScript", async ({ page }) => {
  await page.goto("/?lite=1");
  await expect(page.locator("h1")).toHaveText(profile.name);
  await expect(page.locator("canvas")).toHaveCount(0);
  const read = page.locator("#read");
  await expect(read).toBeVisible();
  // every project, linking to its page
  for (const p of projectList) await expect(read.locator(`a[href="/work/${p.slug}"]`).first()).toBeAttached();
  // the contact list: one of each (the More work section also links to GitHub, outside it)
  expect(await read.locator("a[data-contact]").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(Object.values(CONTACT));
  expect(contact.email).toBe("parrvcodes@gmail.com");
});

for (const p of projectList) {
  test(`/work/${p.slug} without JavaScript`, async ({ page }) => {
    await page.goto(`/work/${p.slug}`);
    await expect(page.locator("h1")).toHaveText(p.title);
    await expect(page).toHaveTitle(`${p.title} — Parrv Luthra`);
    if (p.install) await expect(page.locator("code")).toHaveText(p.install);
    await expect(page.getByText(p.oneLiner, { exact: false }).first()).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/work/${p.slug}$`));
  });
}
