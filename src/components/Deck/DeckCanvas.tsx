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
import { ChapterViews } from "@/components/Analytics/ChapterViews";
import { Announcer } from "./Announcer";
import { ChapterPicker, Portrait, SkipLink } from "./Portrait";
import { ReplayButton } from "./ReplayButton";

/** Mounts the canvas and owns the single engine instance (see acquireEngine). */
export default function DeckCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const spacer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !spacer.current) return;
    acquireEngine(canvas, spacer.current, sceneEntries);
    return () => releaseEngine(canvas);
  }, []);

  return (
    <>
      <SkipLink />
      <canvas ref={ref} className={styles.gl} role="img" aria-label={ui.canvasLabel} />
      {/* in normal flow, so the document is as long as the film; the engine sets its height */}
      <div ref={spacer} className={styles.spacer} aria-hidden />
      <ChapterBar />
      <ChapterPicker />
      <Portrait />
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
      <Announcer />
      <ChapterViews />
    </>
  );
}
