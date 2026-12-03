"use client";
import { useEffect, useState } from "react";
import { ui } from "@/content";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

function hintText(): string {
  if (!matchMedia("(pointer:coarse)").matches) return ui.hint;
  return innerHeight > innerWidth ? ui.hintTouchPortrait : ui.hintTouch;
}

/** Bottom-right hint; fades 2.5 s after the first interaction. */
export function Hint() {
  const touched = useDeck((s) => s.touched);
  const [text] = useState(hintText);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!touched) return;
    const id = setTimeout(() => setGone(true), 2500);
    return () => clearTimeout(id);
  }, [touched]);
  return (
    <div className={styles.hint} style={{ opacity: gone ? 0 : 1 }}>
      {text}
    </div>
  );
}

export function Paused() {
  const show = useDeck((s) => !s.playing && !s.ended);
  return (
    <div className={styles.paused} style={{ opacity: show ? 1 : 0 }}>
      {ui.paused}
    </div>
  );
}
