"use client";
import { notes, ui } from "@/content";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Speaker notes for the current beat; N toggles. */
export function Notes({ keys }: { keys: readonly (keyof typeof notes)[] }) {
  const open = useDeck((s) => s.notesOpen);
  const cur = useDeck((s) => s.cur);
  const beat = useDeck((s) => s.beat);
  const chapters = useDeck((s) => s.chapters);
  if (!open) return null;
  const key = keys[cur];
  const chapter = chapters[cur];
  if (!key || !chapter) return null;
  return (
    <div className={styles.notes} data-lenis-prevent>
      {notes[key][beat] ?? ""}
      <small>{ui.notesFooter(chapter.label, cur + 1, chapters.length, beat + 1, chapter.beats)}</small>
    </div>
  );
}
