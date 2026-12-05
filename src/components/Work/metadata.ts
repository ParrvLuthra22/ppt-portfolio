import type { Metadata } from "next";
import { getProject, projectList, ui } from "@/content";

/** Every project gets a static work page (and an intercepted panel). */
export function workParams(): { slug: string }[] {
  return projectList.map((p) => ({ slug: p.slug }));
}

export async function workMetadata(params: Promise<{ slug: string }>): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  const title = ui.work.pageTitle(p.title);
  return {
    title,
    description: p.oneLiner,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: { title, description: p.oneLiner, type: "article" },
    twitter: { card: "summary_large_image", title, description: p.oneLiner },
  };
}
