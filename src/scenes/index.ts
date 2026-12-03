import { chapters, type ChapterId } from "@/content";
import type { SceneEntry } from "@/engine/engine";
import type { TransitionName } from "@/engine/transitions";
import type { SceneFactory } from "@/engine/types";

function entry(key: ChapterId, create: SceneFactory, enter: TransitionName | null): SceneEntry & { key: ChapterId } {
  const chapter = chapters.find((c) => c.id === key);
  if (!chapter) throw new Error(`No chapter for scene "${key}"`);
  return { key, create, enter, label: chapter.label };
}

/** Scenes in legacy order, each with the transition that enters it. */
const registry: readonly (SceneEntry & { key: ChapterId })[] = [];

export const sceneEntries: readonly SceneEntry[] = registry;
export const sceneKeys: readonly ChapterId[] = registry.map((e) => e.key);
// referenced so the helper stays type-checked until scenes are registered
void entry;
