"use client";
import { useEffect, useSyncExternalStore } from "react";
import { chapters, ui } from "@/content";
import { siteMode, type LiteReason } from "./mode";
import styles from "./Static.module.css";

const REASONS: readonly LiteReason[] = ["asked", "save-data", "slow", "webgl"];

/**
 * The text version's behaviour: it keeps the hidden text out of the Tab order
 * while the film plays (screen readers still reach it), and follows
 * /#chapter links. Its note (LiteNote) is server-rendered.
 */
export function LiteBar() {
  const mode = useSyncExternalStore(siteMode.subscribe, siteMode.get, siteMode.getServer);

  useEffect(() => {
    const root = document.getElementById("read");
    if (!root || !mode) return;
    root.querySelectorAll<HTMLElement>("a").forEach((a) => {
      if (mode === "film") a.tabIndex = -1;
      else a.removeAttribute("tabindex");
    });
    if (mode !== "lite") return;
    // the film's chapter links (/#vantage) land on the same chapter here
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (chapters.some((c) => c.id === id)) document.getElementById(`read-${id}`)?.scrollIntoView();
    };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, [mode]);

  return null;
}

/**
 * Top of the text version: why it is showing and, where the film can play,
 * a way back to it. Every reason is in the HTML; CSS shows the one in
 * html[data-lite], which the head script sets before the first paint, so
 * nothing moves when the page hydrates.
 */
export function LiteNote() {
  return (
    <p className={styles.bar} role="note">
      {REASONS.map((r) => (
        <span key={r} className={styles.why} data-why={r}>
          {ui.lite.why[r]}
        </span>
      ))}
      {/* a full page load on purpose, so the head script decides again: a soft <Link> would keep text mode */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.watch} href="/?film=1">
        {ui.lite.watch} <span aria-hidden>→</span>
      </a>
    </p>
  );
}
