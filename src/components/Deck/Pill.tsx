"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getProject, ui } from "@/content";
import { deckActions } from "@/engine/actions";
import { pillButton } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Lets the engine (scenes, Explore cards) navigate with the Next.js router, without scrolling the film. */
export function RouterBridge() {
  const router = useRouter();
  useEffect(() => {
    deckActions.navigate = (href) => router.push(href, { scroll: false });
    return () => {
      deckActions.navigate = null;
    };
  }, [router]);
  return null;
}

/** "Open project" under a project scene's text column (key O); in shared chapters it names the beat's project. */
export function Pill() {
  const pill = useDeck((s) => s.pill);
  const on = useDeck((s) => s.pillOn);
  const project = pill && getProject(pill.slug);
  if (!pill || !project) return null;
  return (
    <button
      ref={(el) => {
        pillButton.current = el;
      }}
      type="button"
      className={`${styles.pill} ${on ? styles.pillOn : ""}`}
      style={{ left: pill.x, top: pill.y }}
      inert={!on}
      aria-label={ui.work.openProjectAria(project.title)}
      onClick={(e) => {
        // focus comes back here when the panel closes (Safari doesn't focus buttons on click)
        e.currentTarget.focus({ preventScroll: true });
        deckActions.openProject(project.slug);
      }}
    >
      {pill.named ? ui.work.openNamed(project.title) : ui.work.openProject}
      <span aria-hidden className={styles.pillArrow}>
        →
      </span>
      <kbd aria-hidden className={styles.pillKey}>
        {ui.work.key}
      </kbd>
    </button>
  );
}
