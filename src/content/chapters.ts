import type { Chapter, ChapterId } from "./types";

/* The nine chapters in legacy order; labels from the legacy CHAPTERS array. */
export const chapters = [
  { id: "intro", label: "Intro", items: [] },
  { id: "drishti", label: "Drishti", items: ["drishti"] },
  { id: "vantage", label: "Vantage", items: ["vantage"] },
  { id: "vesper", label: "Vesper and Friday", items: ["vesper", "friday"] },
  { id: "agents", label: "MMAS and Anvil", items: ["mmas", "anvil"] },
  { id: "upsosh", label: "upSosh", items: ["upsosh"] },
  { id: "experience", label: "Experience", items: ["hecta", "mercor", "tox21-research"] },
  {
    id: "wall",
    label: "More work",
    items: [
      "creatorlyff",
      "lcc-tracker",
      "echosphere",
      "complaint-dashboard",
      "garment-pos",
      "derm-funnel",
      "drip-theka",
      "zuary",
      "coolcliq",
      "decision-replay",
    ],
  },
  { id: "contact", label: "Contact", items: [] },
] as const satisfies readonly Chapter[];

/** Position of a chapter in the deck (0-based). */
export function chapterIndex(id: ChapterId): number {
  return chapters.findIndex((c) => c.id === id);
}
