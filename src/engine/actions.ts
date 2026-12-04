import { upsoshLive } from "@/demos/upsosh/state";
import { deckControls } from "./store";

/*
 * Entry points scenes and Explore-mode cards call for features outside the
 * engine. The deck registers \`navigate\` (the Next.js router) when it mounts.
 */
export const deckActions = {
  /** Soft navigation inside the app, set by the deck; null before it mounts. */
  navigate: null as ((href: string) => void) | null,
  /** Open a project's panel over the film (the intercepted /work/<slug> route). */
  openProject(slug: string): void {
    deckActions.navigate?.(`/work/${slug}`);
  },
  /** Open the booking demo for an event at a map pin; the card takes over from Explore's. */
  openBooking(eventType: string, pin: number): void {
    upsoshLive.set({ event: eventType, pin, request: upsoshLive.get().request + 1 });
    deckControls.current?.closeCard();
  },
};
