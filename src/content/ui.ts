import { profile } from "./profile";

/* Deck chrome: everything outside the 3D frame. Copied from legacy, plus the Scroll/Play controls. */
export const ui = {
  pageTitle: `${profile.name} — Work`,
  canvasLabel: `Portfolio presentation by ${profile.name}. Scroll, click or press the right arrow to advance.`,
  loading: profile.name,
  /** Play mode (legacy autoplay). */
  hint: "Click or → to skip ahead · Space to pause · the bar below jumps to any project",
  hintTouch: "Tap to skip ahead",
  hintTouchPortrait: "Tap to skip ahead · Turn your phone sideways for the full view",
  /** Scroll mode (the default). */
  hintScroll: "Scroll to play · Space for autoplay · the bar below jumps to any project",
  hintScrollTouch: "Swipe up to play",
  hintScrollTouchPortrait: "Swipe up to play · Turn your phone sideways for the full view",
  mode: {
    scroll: "Scroll",
    play: "Play",
    /** Accessible name of the toggle: what pressing it does. */
    aria: (current: "scroll" | "play") => (current === "scroll" ? "Switch to autoplay" : "Switch to scroll mode"),
  },
  replay: "Watch again",
  explore: {
    enter: "Explore",
    leave: "Back to film",
    help: "Drag to orbit  ·  scroll or pinch to zoom  ·  Tab for hotspots  ·  Esc to return",
    book: "Book",
    openProject: "Open project",
    close: "Close",
  },
  /** Project panels and the standalone /work pages. Not in legacy. */
  work: {
    openProject: "Open project",
    openProjectAria: (title: string) => `Open project: ${title}`,
    /** Key that opens the panel from the film. */
    key: "O",
    close: "Close",
    closeAria: "Close project",
    role: "Role",
    whatItDoes: "What it does",
    numbers: "In numbers",
    architecture: "Architecture",
    architectureAria: (steps: readonly string[]) => `Architecture, in order: ${steps.join(", then ")}.`,
    stack: "Stack",
    links: "Links",
    github: "GitHub",
    live: "Live",
    next: "Next project",
    watch: "Watch the film",
    home: profile.name,
    pageTitle: (project: string) => `${project} — ${profile.name}`,
  },
  /** Tag drawn next to illustrative values (CLAUDE.md: Facts). Not in legacy. */
  demoLabel: "DEMO",
  webglError: {
    title: "This needs WebGL 2.",
    body: "Open it in a recent Chrome, Safari or Firefox on a laptop.",
  },
  barTooltip: (index: number, label: string) => `${index + 1}  ${label}`,
  barAriaLabel: (label: string) => `Go to ${label}`,
  notesFooter: (chapter: string, scene: number, scenes: number, step: number, steps: number) =>
    `${chapter}  ·  scene ${scene} of ${scenes}, step ${step} of ${steps}  ·  ← → move  ·  1–9 jump  ·  Space scroll / play  ·  N notes  ·  R restart`,
} as const;
