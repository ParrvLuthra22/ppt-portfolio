import { live } from "../live";
import { trace, type Trace } from "./trace";

/**
 * The Vantage demo, shared by its DOM (scrubber, buttons, span card) and the
 * scene (playhead, bars, eval card). head null: the film's own playhead.
 */
export const vantageLive = live({
  trace: trace as Trace,
  head: null as number | null,
  /** Row of the span whose card is open. */
  selected: null as number | null,
  /** A replay is running: the eval card waits for it to finish. */
  replaying: false,
  /** The demo has been used: the eval card stays up. */
  touched: false,
});
