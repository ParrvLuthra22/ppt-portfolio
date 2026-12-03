"use client";
import { useEffect, useRef } from "react";
import { ui } from "@/content";
import { acquireEngine, releaseEngine } from "@/engine/engine";
import { sceneEntries, sceneKeys } from "@/scenes";
import { ChapterBar } from "./ChapterBar";
import styles from "./Deck.module.css";
import { Hint, Paused } from "./Hint";
import { LinkOverlay } from "./LinkOverlay";
import { Notes } from "./Notes";
import { ReplayButton } from "./ReplayButton";
import { useDeck } from "./useDeck";

/** Mounts the canvas and owns the single engine instance (see acquireEngine). */
export default function DeckCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const failed = useDeck((s) => s.status === "failed");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    acquireEngine(canvas, sceneEntries);
    return () => releaseEngine(canvas);
  }, []);

  return (
    <>
      <canvas ref={ref} className={styles.gl} aria-label={ui.canvasLabel} />
      <ChapterBar />
      <Hint />
      <Paused />
      <Notes keys={sceneKeys} />
      <LinkOverlay />
      <ReplayButton />
      {failed && (
        <div className={styles.err}>
          <div>
            {ui.webglError.title}
            <br />
            <span>{ui.webglError.body}</span>
          </div>
        </div>
      )}
    </>
  );
}
