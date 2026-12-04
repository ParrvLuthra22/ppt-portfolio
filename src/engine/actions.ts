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
  /** Open the booking demo for an event (P08; does nothing yet). */
  openBooking(eventType: string): void {
    void eventType;
  },
};
