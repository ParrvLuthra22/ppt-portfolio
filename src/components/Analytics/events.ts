import { track } from "@vercel/analytics";

/*
 * The site's four custom events, sent to Vercel Web Analytics (cookieless;
 * no other tracker runs). Properties are labels from src/content, never
 * anything a visitor typed.
 */

/** Chapters already counted on this page load: one chapter_view per chapter per visit. */
const viewed = new Set<string>();
/** Demos already counted on this page load. */
const used = new Set<string>();

export const analytics = {
  chapterView(chapter: string): void {
    if (viewed.has(chapter)) return;
    viewed.add(chapter);
    track("chapter_view", { chapter });
  },
  panelOpen(project: string): void {
    track("panel_open", { project });
  },
  demoUsed(demo: string): void {
    if (used.has(demo)) return;
    used.add(demo);
    track("demo_used", { demo });
  },
  contactClick(channel: "email" | "linkedin" | "github" | "other", from: string): void {
    track("contact_click", { channel, from });
  },
};

/** Which contact channel a link goes to, from its href. */
export function contactChannel(href: string): "email" | "linkedin" | "github" | "other" {
  if (href.startsWith("mailto:")) return "email";
  if (href.includes("linkedin.com")) return "linkedin";
  if (href.includes("github.com")) return "github";
  return "other";
}
