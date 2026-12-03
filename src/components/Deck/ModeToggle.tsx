"use client";
import { ui } from "@/content";
import { deckControls } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Bottom-left Scroll / Play switch (Space does the same). */
export function ModeToggle() {
  const mode = useDeck((s) => s.mode);
  const ready = useDeck((s) => s.status === "ready");
  return (
    <button
      type="button"
      className={styles.mode}
      aria-label={ui.mode.aria(mode)}
      style={{ opacity: ready ? 1 : 0 }}
      onClick={(e) => {
        e.stopPropagation();
        deckControls.current?.interact();
        deckControls.current?.toggleMode();
        if (e.detail > 0) e.currentTarget.blur();
      }}
    >
      <span className={mode === "scroll" ? styles.on : undefined}>{ui.mode.scroll}</span>
      <span aria-hidden>/</span>
      <span className={mode === "play" ? styles.on : undefined}>{ui.mode.play}</span>
    </button>
  );
}
