import { profile } from "./profile";

/* Deck chrome: everything outside the 3D frame. Copied from legacy, plus the Scroll/Play controls. */
export const ui = {
  canvasLabel: `Portfolio presentation by ${profile.name}. Scroll, click or press the right arrow to advance; press 1 to 9 to jump to a chapter. A text version is linked at the start of the page.`,
  loading: profile.name,
  /** Play mode (legacy autoplay). */
  hint: "Click or → to skip ahead · Space to pause · the bar below jumps to any project",
  hintTouch: "Tap to skip ahead",
  /** Scroll mode (the default). */
  hintScroll: "Scroll to play · Space for autoplay · the bar below jumps to any project",
  hintScrollTouch: "Swipe up to play",
  mode: {
    scroll: "Scroll",
    play: "Play",
    /** Accessible name of the toggle: what pressing it does. */
    aria: (current: "scroll" | "play") => (current === "scroll" ? "Switch to autoplay" : "Switch to scroll mode"),
  },
  replay: "Watch again",
  /** Portrait phones: the film plays letterboxed, with a way to the text version. Not in legacy. */
  portrait: {
    rotate: "Rotate for the full film",
    readInstead: "Read instead",
    readInsteadAria: "Read the portfolio as text instead",
    chapter: "Chapter",
    chapterAria: "Go to chapter",
  },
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
    /** The pill in chapters with more than one project names the one it opens. */
    openNamed: (title: string) => `Open ${title}`,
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
    install: "Install",
    copy: "Copy",
    copied: "Copied",
    copyAria: "Copy the install command",
    github: "GitHub",
    live: "Live",
    next: "Next project",
    watch: "Watch the film",
    home: profile.name,
    pageTitle: (project: string) => `${project} — ${profile.name}`,
  },
  /** Tag drawn next to illustrative values (CLAUDE.md: Facts). Not in legacy. */
  demoLabel: "DEMO",
  /** The static, text-only version of the site: what search engines read, and what plays when the film can't. Not in legacy. */
  lite: {
    label: "The portfolio as text",
    contents: "Contents",
    /** Why the reader is seeing the text version, by the reason the page chose it. */
    why: {
      asked: "You’re reading the text version of this portfolio.",
      "save-data": "Data Saver is on, so this is the text version of the portfolio.",
      slow: "The film was running slowly on this device, so this is the text version.",
      webgl: "This browser can’t play the film (it needs WebGL 2), so this is the text version.",
    },
    watch: "Watch the film instead",
    skip: "Skip to the text version",
    projectPage: (title: string) => `${title}: the full project`,
    stack: "Stack",
    numbers: "In numbers",
  },
  barTooltip: (index: number, label: string) => `${index + 1}  ${label}`,
  barAriaLabel: (label: string) => `Go to ${label}`,
  notesFooter: (chapter: string, scene: number, scenes: number, step: number, steps: number) =>
    `${chapter}  ·  scene ${scene} of ${scenes}, step ${step} of ${steps}  ·  ← → move  ·  1–9 jump  ·  Space scroll / play  ·  N notes  ·  R restart`,
} as const;
