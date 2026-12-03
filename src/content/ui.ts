import { profile } from "./profile";

/* Deck chrome: everything outside the 3D frame. Copied exactly from legacy. */
export const ui = {
  pageTitle: `${profile.name} — Work`,
  canvasLabel: `Portfolio presentation by ${profile.name}. Click or press the right arrow to advance.`,
  loading: profile.name,
  hint: "Click or → to skip ahead · Space to pause · the bar below jumps to any project",
  hintTouch: "Tap to skip ahead",
  hintTouchPortrait: "Tap to skip ahead · Turn your phone sideways for the full view",
  paused: "Paused · Space to play",
  replay: "Watch again",
  /** Tag drawn next to illustrative values (CLAUDE.md: Facts). Not in legacy. */
  demoLabel: "DEMO",
  webglError: {
    title: "This needs WebGL 2.",
    body: "Open it in a recent Chrome, Safari or Firefox on a laptop.",
  },
  barTooltip: (index: number, label: string) => `${index + 1}  ${label}`,
  barAriaLabel: (label: string) => `Go to ${label}`,
  notesFooter: (chapter: string, scene: number, scenes: number, step: number, steps: number) =>
    `${chapter}  ·  scene ${scene} of ${scenes}, step ${step} of ${steps}  ·  ← → move  ·  1–9 jump  ·  Space pause  ·  N notes  ·  R restart`,
} as const;
