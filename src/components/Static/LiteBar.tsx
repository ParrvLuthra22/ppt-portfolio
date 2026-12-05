"use client";
import { useEffect, useSyncExternalStore } from "react";
import { chapters, ui } from "@/content";
import { siteMode } from "./mode";
import styles from "./Static.module.css";

/**
 * Top of the text version: why it is showing and, where the film can play,
 * a way back to it. It also keeps the hidden text out of the Tab order while
 * the film plays (screen readers still reach it), and follows /#chapter links.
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

  if (mode !== "lite") return null;
  const reason = siteMode.reason() ?? "asked";
  return (
    <p className={styles.bar} role="note">
      <span>{ui.lite.why[reason]}</span>
      {reason !== "webgl" && (
        // a full page load on purpose, so the head script decides again: a soft <Link> would keep text mode
        // eslint-disable-next-line @next/next/no-html-link-for-pages
        <a href="/?film=1">
          {ui.lite.watch} <span aria-hidden>→</span>
        </a>
      )}
    </p>
  );
}
