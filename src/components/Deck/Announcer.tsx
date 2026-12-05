"use client";
import { useEffect, useState } from "react";
import { chapters } from "@/content";
import { beatText } from "@/content/beats";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** How long the film must rest on a beat before it is read out: scrolling past beats stays quiet. */
const SETTLE_MS = 700;

/**
 * A polite live region over the canvas: once the film settles on a beat,
 * screen readers hear the chapter and what the beat shows.
 */
export function Announcer() {
  const cur = useDeck((s) => s.cur);
  const beat = useDeck((s) => s.beat);
  const ready = useDeck((s) => s.status === "ready");
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!ready) return;
    const ch = chapters[cur];
    const text = ch && beatText[ch.id][beat];
    if (!text) return;
    const id = setTimeout(() => setSaid(`${ch.label}. ${text}`), SETTLE_MS);
    return () => clearTimeout(id);
  }, [cur, beat, ready]);
  return (
    <div className={styles.sr} role="status" aria-live="polite" aria-atomic="true">
      {said}
    </div>
  );
}
