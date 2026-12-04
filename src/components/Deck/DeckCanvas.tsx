"use client";
import { useEffect, useRef } from "react";
import { ui } from "@/content";
import { acquireEngine, releaseEngine } from "@/engine/engine";
import { sceneEntries, sceneKeys } from "@/scenes";
import { ChapterBar } from "./ChapterBar";
import styles from "./Deck.module.css";
import { ExploreButton, ExploreCard } from "./Explore";
import { Hint } from "./Hint";
import { LinkOverlay } from "./LinkOverlay";
import { ModeToggle } from "./ModeToggle";
import { Demos } from "@/components/Demos";
import { Notes } from "./Notes";
import { Pill, RouterBridge } from "./Pill";
import { ReplayButton } from "./ReplayButton";
import { useDeck } from "./useDeck";

/** Mounts the canvas and owns the single engine instance (see acquireEngine). */
export default function DeckCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const failed = useDeck((s) => s.status === "failed");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !spacer.current) return;
    acquireEngine(canvas, spacer.current, sceneEntries);
    return () => releaseEngine(canvas);
  }, []);

  return (
    <>
      <canvas ref={ref} className={styles.gl} aria-label={ui.canvasLabel} />
      {/* in normal flow, so the document is as long as the film; the engine sets its height */}
      <div ref={spacer} className={styles.spacer} aria-hidden />
      <ChapterBar />
      <Hint />
      <ModeToggle />
      <Notes keys={sceneKeys} />
      <LinkOverlay />
      <ReplayButton />
      <ExploreButton />
      <ExploreCard />
      <Pill />
      <Demos />
      <RouterBridge />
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
