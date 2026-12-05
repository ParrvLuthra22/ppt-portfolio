"use client";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Invisible anchors over links the scenes draw into the canvas. */
export function LinkOverlay() {
  const links = useDeck((s) => s.links);
  return (
    <div>
      {links.map((l) => {
        const mail = l.href.startsWith("mailto:");
        return (
          <a
            key={l.href}
            className={styles.link}
            href={l.href}
            data-contact
            aria-label={l.label}
            target={mail ? undefined : "_blank"}
            rel={mail ? undefined : "noopener"}
            style={{ left: l.x, top: l.y, width: l.w, height: l.h }}
          >
            {l.label}
          </a>
        );
      })}
    </div>
  );
}
