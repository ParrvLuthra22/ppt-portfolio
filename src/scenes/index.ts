import { chapters, type ChapterId } from "@/content";
import type { SceneEntry } from "@/engine/engine";
import type { TransitionName } from "@/engine/transitions";
import type { SceneFactory } from "@/engine/types";
import { createAgents } from "./agents";
import { createClose } from "./close";
import { createDrishti } from "./drishti";
import { createExperience } from "./experience";
import { createIntro } from "./intro";
import { createUpsosh } from "./upsosh";
import { createVantage } from "./vantage";
import { createVesper } from "./vesper";
import { createWall } from "./wall";

function entry(key: ChapterId, create: SceneFactory, enter: TransitionName | null): SceneEntry & { key: ChapterId } {
  const chapter = chapters.find((c) => c.id === key);
  if (!chapter) throw new Error(`No chapter for scene "${key}"`);
  return { key, create, enter, label: chapter.label };
}

/** Scenes in legacy order, each with the transition that enters it. */
const registry: readonly (SceneEntry & { key: ChapterId })[] = [
  entry("intro", createIntro, null),
  entry("drishti", createDrishti, "scan"),
  entry("vantage", createVantage, "glitch"),
  entry("vesper", createVesper, "ripple"),
  entry("agents", createAgents, "pixel"),
  entry("upsosh", createUpsosh, "iris"),
  entry("experience", createExperience, "slide"),
  entry("wall", createWall, "scan"),
  entry("contact", createClose, "burn"),
];

export const sceneEntries: readonly SceneEntry[] = registry;
export const sceneKeys: readonly ChapterId[] = registry.map((e) => e.key);
