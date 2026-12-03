"use client";
import type { MouseEvent } from "react";
import { ui } from "@/content";
import { barFills, deckControls } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

export function ChapterBar() {
  const chapters = useDeck((s) => s.chapters);
  const onClick = (i: number) => (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    deckControls.current?.interact();
    deckControls.current?.goTo(i);
    if (e.detail > 0) e.currentTarget.blur();
  };
  return (
    <div className={styles.bar}>
      {chapters.map((c, i) => (
        <button
          key={i}
          type="button"
          style={{ flex: c.beats }}
          data-t={ui.barTooltip(i, c.label)}
          aria-label={ui.barAriaLabel(c.label)}
          onClick={onClick(i)}
        >
          <i>
            <b
              ref={(el) => {
                barFills[i] = el;
                return () => {
                  if (barFills[i] === el) barFills[i] = null;
                };
              }}
            />
          </i>
        </button>
      ))}
    </div>
  );
}
