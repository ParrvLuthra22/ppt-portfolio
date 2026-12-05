"use client";
import { useEffect } from "react";
import { chapters } from "@/content";
import { useDeck } from "@/components/Deck/useDeck";
import { analytics } from "./events";

/** How long the film must stay in a chapter for it to count as viewed: scrolling through doesn't. */
const DWELL_MS = 1500;

/** chapter_view: once per chapter per visit, after the reader has stayed in it. */
export function ChapterViews() {
  const cur = useDeck((s) => s.cur);
  const ready = useDeck((s) => s.status === "ready");
  useEffect(() => {
    const id = chapters[cur]?.id;
    if (!ready || !id) return;
    const t = setTimeout(() => analytics.chapterView(id), DWELL_MS);
    return () => clearTimeout(t);
  }, [cur, ready]);
  return null;
}
