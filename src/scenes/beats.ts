import type { ChapterId } from "@/content";
import type { Beat } from "@/engine/types";

/*
 * Every scene's beats (seconds; identical to legacy), kept apart from the
 * scenes so the timeline, the chapter bar and scroll length are known before
 * any scene module has loaded.
 */
export const BEATS = {
  intro: [
    { dur: 3.4, hold: 2.6 },
    { dur: 2.2, hold: 3.4 },
  ],
  drishti: [
    { dur: 2.6, hold: 2.4 },
    { dur: 2.6, hold: 2.8 },
    { dur: 2.4, hold: 3.6 },
    { dur: 1.8, hold: 5 },
  ],
  vantage: [
    { dur: 2.6, hold: 2.6 },
    { dur: 3.4, hold: 2.6 },
    { dur: 2.2, hold: 3.4 },
    { dur: 2.0, hold: 4.6 },
  ],
  vesper: [
    { dur: 2.4, hold: 2.4 },
    { dur: 5.8, hold: 1.6 },
    { dur: 2.0, hold: 3.6 },
    { dur: 2.2, hold: 4.0 },
    { dur: 2.0, hold: 4.4 },
  ],
  agents: [
    { dur: 2.4, hold: 2.2 },
    { dur: 2.4, hold: 4.6 },
    { dur: 2.8, hold: 5.2 },
  ],
  upsosh: [
    { dur: 2.6, hold: 2.4 },
    { dur: 2.8, hold: 3.6 },
    { dur: 3.2, hold: 4.6 },
  ],
  experience: [
    { dur: 2.2, hold: 4.4 },
    { dur: 2.2, hold: 4.2 },
    { dur: 2.2, hold: 5.0 },
  ],
  wall: [
    { dur: 2.6, hold: 2.6 },
    { dur: 1.8, hold: 3.0 },
    { dur: 1.8, hold: 3.0 },
    { dur: 1.8, hold: 3.0 },
    { dur: 1.8, hold: 4.4 },
  ],
  contact: [
    { dur: 3.4, hold: 2.2 },
    { dur: 2.4, hold: 3.2 },
    { dur: 2.8, hold: Infinity },
  ],
} as const satisfies Record<ChapterId, readonly Beat[]>;
