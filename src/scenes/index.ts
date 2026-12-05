import { chapters, type ChapterId } from "@/content";
import type { SceneEntry } from "@/engine/engine";
import type { TransitionName } from "@/engine/transitions";
import type { SceneFactory } from "@/engine/types";
import { BEATS } from "./beats";
import { createIntro } from "./intro";

function entry(key: ChapterId, load: () => Promise<SceneFactory>, enter: TransitionName | null): SceneEntry & { key: ChapterId } {
  const chapter = chapters.find((c) => c.id === key);
  if (!chapter) throw new Error(`No chapter for scene "${key}"`);
  return { key, load, beats: BEATS[key], enter, label: chapter.label };
}

/**
 * Scenes in legacy order, each with the transition that enters it. The Intro
 * ships with the engine; every other scene is its own chunk, loaded on demand.
 */
const registry: readonly (SceneEntry & { key: ChapterId })[] = [
  entry("intro", () => Promise.resolve(createIntro), null),
  entry("drishti", () => import("./drishti").then((m) => m.createDrishti), "scan"),
  entry("vantage", () => import("./vantage").then((m) => m.createVantage), "glitch"),
  entry("vesper", () => import("./vesper").then((m) => m.createVesper), "ripple"),
  entry("agents", () => import("./agents").then((m) => m.createAgents), "pixel"),
  entry("upsosh", () => import("./upsosh").then((m) => m.createUpsosh), "iris"),
  entry("experience", () => import("./experience").then((m) => m.createExperience), "slide"),
  entry("wall", () => import("./wall").then((m) => m.createWall), "scan"),
  entry("contact", () => import("./close").then((m) => m.createClose), "burn"),
];

export const sceneEntries: readonly SceneEntry[] = registry;
export const sceneKeys: readonly ChapterId[] = registry.map((e) => e.key);
