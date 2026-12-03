"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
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

export default function Deck() {
  return (
    <div className={styles.root}>
      <DeckCanvas />
      <Loader />
    </div>
  );
}
