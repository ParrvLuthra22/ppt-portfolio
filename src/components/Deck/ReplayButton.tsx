"use client";
import { ui } from "@/content";
import { deckControls } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

export function ReplayButton() {
  const show = useDeck((s) => s.ended && !s.inTransition);
  if (!show) return null;
  return (
    <button
      type="button"
      className={styles.replay}
      onClick={(e) => {
        e.stopPropagation();
        deckControls.current?.restart();
      }}
    >
      {ui.replay}
    </button>
  );
}
