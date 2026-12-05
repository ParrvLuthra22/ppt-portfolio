"use client";
import type { MouseEvent } from "react";
import { siteMode } from "@/components/Static/mode";
import { ui } from "@/content";
import { deckControls } from "@/engine/store";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

/** Switch to the text version in place: the film's engine unmounts and the static page shows. */
export function readInstead(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  e.stopPropagation();
  history.replaceState(history.state, "", "/?lite=1");
  siteMode.toLite("asked");
  scrollTo(0, 0);
}

/**
 * Portrait phones: the film plays letterboxed; above it, a nudge to rotate
 * and a plain way to read the portfolio instead. CSS shows it only on
 * portrait touch screens.
 */
export function Portrait() {
  const ready = useDeck((s) => s.status === "ready");
  return (
    <div className={styles.portrait} style={{ opacity: ready ? 1 : 0 }}>
      <p className={styles.rotate}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <rect x="7" y="3" width="10" height="18" rx="2" />
          <path d="M3 9a9 9 0 0 1 3-5M21 15a9 9 0 0 1-3 5" />
        </svg>
        {ui.portrait.rotate}
      </p>
      {/* href for a new tab or no JavaScript: the head script reads ?lite=1 */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.readInstead} href="/?lite=1" aria-label={ui.portrait.readInsteadAria} onClick={readInstead}>
        {ui.portrait.readInstead} <span aria-hidden>→</span>
      </a>
    </div>
  );
}

/** The first stop for Tab over the film: straight to the text version. */
export function SkipLink() {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a className="skip" href="/?lite=1" onClick={readInstead}>
      {ui.lite.skip}
    </a>
  );
}

/** Portrait phones: the chapter bar is too narrow to tap, so a native picker stands in for it. */
export function ChapterPicker() {
  const chapters = useDeck((s) => s.chapters);
  const cur = useDeck((s) => s.cur);
  if (!chapters.length) return null;
  return (
    <label className={styles.picker}>
      <span className={styles.sr}>{ui.portrait.chapterAria}</span>
      <select
        value={cur}
        onChange={(e) => {
          deckControls.current?.interact();
          deckControls.current?.goTo(+e.target.value);
        }}
      >
        {chapters.map((c, i) => (
          <option key={c.label} value={i}>
            {`${i + 1}  ${c.label}`}
          </option>
        ))}
      </select>
    </label>
  );
}
