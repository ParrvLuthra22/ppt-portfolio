import { projectList } from "@/content";
import { expect, test } from "./fixtures";

/** A field the content leaves empty renders nothing: no placeholder, empty element or dangling separator. */
test.use({ javaScriptEnabled: false });

const PAGES = ["/?lite=1", ...projectList.map((p) => `/work/${p.slug}`)];

for (const path of PAGES) {
  test(`no empty fields: ${path}`, async ({ page }) => {
    await page.goto(path);
    const bad = await page.locator(path.startsWith("/work/") ? "main" : "#read").evaluate((root) => {
      const out: string[] = [];
      for (const el of root.querySelectorAll("p, dl, dt, dd, ul, li, a, h1, h2, h3, h4, span, section")) {
        const text = (el.textContent ?? "").trim();
        const where = `<${el.tagName.toLowerCase()} class="${el.className}">`;
        if (el.closest("[aria-hidden]")) continue;
        if (!text) out.push(`empty ${where}`);
        else if (/\b(TBD|TODO|undefined|null|NaN)\b/.test(text)) out.push(`placeholder ${where}: ${text}`);
        else if (/^[·|,;:—–]|[·|,;—–]$|·\s*·/.test(text)) out.push(`dangling separator ${where}: ${text}`);
      }
      return out;
    });
    expect(bad).toEqual([]);
  });
}
