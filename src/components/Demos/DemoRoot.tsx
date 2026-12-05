"use client";
import { useRef, type ReactNode } from "react";
import { analytics } from "@/components/Analytics/events";
import { demos, ui } from "@/content";
import { deckControls, demoDock, type DemoId } from "@/engine/store";
import { useDeck } from "@/components/Deck/useDeck";
import styles from "./Demos.module.css";

/**
 * Frame for a mini-demo. Focus inside it holds the film and pauses scrolling
 * and deck keys; Esc (or focus leaving) gives them back. `dock` is laid out
 * around the scene's anchor, which the engine moves every frame; `aside`
 * holds anything fixed to the window (a side card, a sheet).
 */
export function DemoRoot({
  id,
  label,
  title,
  dock,
  aside,
  tools,
}: {
  id: DemoId;
  label: string;
  title: string;
  dock: ReactNode;
  aside?: ReactNode;
  /** Small controls in the header row. */
  tools?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const engaged = useDeck((s) => s.demoEngaged);
  const leave = () => {
    const a = document.activeElement;
    if (a instanceof HTMLElement && root.current?.contains(a)) a.blur();
    deckControls.current?.setDemo(false);
  };
  return (
    <div
      ref={root}
      className={styles.root}
      role="group"
      aria-label={label}
      data-demo={id}
      data-engaged={engaged || undefined}
      data-lenis-prevent
      onFocus={() => {
        deckControls.current?.setDemo(true);
        analytics.demoUsed(id);
      }}
      onBlur={(e) => {
        if (e.relatedTarget instanceof Node && root.current?.contains(e.relatedTarget)) return;
        // a control that goes away or is disabled drops focus for a moment before the demo moves it on: wait a frame
        requestAnimationFrame(() => {
          if (!root.current?.contains(document.activeElement)) deckControls.current?.setDemo(false);
        });
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation(); // Esc leaves the demo only, not Explore mode
        leave();
      }}
      onPointerDown={(e) => {
        // touch and Safari don't focus buttons on tap: engage the demo anyway
        if (!root.current?.contains(document.activeElement)) deckControls.current?.setDemo(true);
        analytics.demoUsed(id);
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={(el) => {
          demoDock.current = el;
          return () => {
            if (demoDock.current === el) demoDock.current = null;
          };
        }}
        className={`${styles.anchor} ${styles[id]}`}
      >
        <div className={styles.dock}>
          <div className={styles.head}>
            <span className={styles.demoTag}>{ui.demoLabel}</span>
            <span className={styles.title}>{title}</span>
            {tools}
            <span className={styles.keyHint} aria-hidden>
              {engaged ? demos.leaveHint : demos.focusHint}
            </span>
          </div>
          {dock}
        </div>
      </div>
      {aside}
    </div>
  );
}
