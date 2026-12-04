import { live } from "../live";

/**
 * The upSosh booking demo, shared by its DOM card and the scene. `event` is
 * the pin label the card books (the film's card is the run club, pin 0).
 */
export const upsoshLive = live({
  event: "RUN CLUB",
  pin: 0,
  /** Bumped by Explore's Book button: show the card there, and focus it. */
  request: 0,
  /** The DOM card is up: the scene stops drawing its own. */
  mounted: false,
  /** performance.now() of the last booking: the scene bursts particles at the pin. */
  burstAt: -Infinity,
});
