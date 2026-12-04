/*
 * Entry points Explore-mode cards call for features built in later phases.
 * They do nothing yet: P07 adds the project panels, P08 the booking demo.
 */
export const deckActions = {
  /** Open a project's panel (P07). */
  openProject(slug: string): void {
    void slug;
  },
  /** Open the booking demo for an event (P08). */
  openBooking(eventType: string): void {
    void eventType;
  },
};
