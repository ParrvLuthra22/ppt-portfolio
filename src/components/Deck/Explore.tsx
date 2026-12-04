"use client";
import { ui } from "@/content";
import { deckControls, exploreCard } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Top-right Explore / Back to film button (E and Esc do the same). */
export function ExploreButton() {
  const available = useDeck((s) => s.exploreAvailable && s.status === "ready");
  const exploring = useDeck((s) => s.exploring);
  if (!available && !exploring) return null;
  return (
    <div className={styles.explore}>
      <button
        type="button"
        aria-pressed={exploring}
        aria-keyshortcuts={exploring ? "Escape" : "E"}
        onClick={(e) => {
          e.stopPropagation();
          deckControls.current?.interact();
          deckControls.current?.toggleExplore();
          if (e.detail > 0) e.currentTarget.blur();
        }}
      >
        {exploring ? ui.explore.leave : ui.explore.enter}
      </button>
      {exploring && <p>{ui.explore.help}</p>}
    </div>
  );
}

/** The glass card for the open hotspot; the engine moves it next to its object every frame. */
export function ExploreCard() {
  const card = useDeck((s) => s.card);
  const focus = useDeck((s) => s.exploreFocus);
  return (
    <>
      <div
        ref={(el) => {
          exploreCard.current = el;
          return () => {
            if (exploreCard.current === el) exploreCard.current = null;
          };
        }}
        className={styles.card}
        role="dialog"
        aria-label={card?.title}
        hidden={!card}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {card && (
          <>
            <div className={styles.cardHead}>
              <h2>{card.title}</h2>
              {card.demo && <span className={styles.demo}>{ui.demoLabel}</span>}
              <button type="button" className={styles.cardClose} aria-label={ui.explore.close} onClick={() => deckControls.current?.closeCard()}>
                ×
              </button>
            </div>
            <p>{card.body}</p>
            {card.action && (
              <button type="button" className={styles.cardAction} onClick={() => deckControls.current?.cardAction()}>
                {card.action}
              </button>
            )}
          </>
        )}
      </div>
      <div className={styles.sr} aria-live="polite">
        {card ? card.title : focus}
      </div>
    </>
  );
}
