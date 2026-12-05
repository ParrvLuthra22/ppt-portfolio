"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { siteMode } from "@/components/Static/mode";
import { ui } from "@/content";
import styles from "./Deck.module.css";
import { useDeck } from "./useDeck";

const DeckCanvas = dynamic(() => import("./DeckCanvas"), { ssr: false });

/** Legacy #load screen: shown until fonts are in and the first frame is drawn, then fades. */
function Loader() {
  const status = useDeck((s) => s.status);
  const [gone, setGone] = useState(false);
  if (gone || status === "failed") return null;
  return (
    <div
      className={`${styles.load} ${status === "ready" ? styles.loadDone : ""}`}
      onTransitionEnd={() => setGone(true)}
      aria-hidden={status === "ready"}
    >
      <p>{ui.loading}</p>
      <div>
        <i />
      </div>
    </div>
  );
}

/**
 * The film, when the page is in film mode (see Static/mode.ts). It gives way
 * to the text version if WebGL 2 fails after all or the Intro runs too slowly;
 * in text mode the engine and three.js are never even downloaded.
 */
export default function Deck() {
  const mode = useSyncExternalStore(siteMode.subscribe, siteMode.get, siteMode.getServer);
  const status = useDeck((s) => s.status);
  useEffect(() => {
    if (status !== "failed" && status !== "lite") return;
    siteMode.toLite(status === "failed" ? "webgl" : "slow");
    scrollTo(0, 0);
  }, [status]);
  return (
    <div className={styles.root}>
      {mode === "film" && <DeckCanvas />}
      {/* server-rendered, so it covers the page from the first paint; CSS hides it unless the film is on */}
      {mode !== "lite" && <Loader />}
    </div>
  );
}
