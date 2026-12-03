"use client";
import { useEffect, useState } from "react";
import { ui } from "@/content";
import type { DeckMode } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

type Device = "pointer" | "touch" | "touchPortrait";

function device(): Device {
  if (!matchMedia("(pointer:coarse)").matches) return "pointer";
  return innerHeight > innerWidth ? "touchPortrait" : "touch";
}

const HINTS: Record<DeckMode, Record<Device, string>> = {
  scroll: { pointer: ui.hintScroll, touch: ui.hintScrollTouch, touchPortrait: ui.hintScrollTouchPortrait },
  play: { pointer: ui.hint, touch: ui.hintTouch, touchPortrait: ui.hintTouchPortrait },
};

/** Bottom-right hint for the current mode; fades 2.5 s after the first interaction. */
export function Hint() {
  const touched = useDeck((s) => s.touched);
  const mode = useDeck((s) => s.mode);
  const [dev] = useState(device);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!touched) return;
    const id = setTimeout(() => setGone(true), 2500);
    return () => clearTimeout(id);
  }, [touched]);
  return (
    <div className={styles.hint} style={{ opacity: gone ? 0 : 1 }}>
      {HINTS[mode][dev]}
    </div>
  );
}
