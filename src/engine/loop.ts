/**
 * requestAnimationFrame loop. Calls onFrame with the raw frame time in
 * seconds (the engine clamps dt to 0.05). Skips while document.hidden and
 * restarts the clock on return, so a background tab doesn't look like one
 * very slow frame.
 */
export function startLoop(onFrame: (raw: number) => void): () => void {
  let last = performance.now();
  let id = 0;
  let alive = true;
  const onVis = () => {
    if (!document.hidden) last = performance.now();
  };
  document.addEventListener("visibilitychange", onVis);
  const loop = (now: number) => {
    if (!alive) return;
    if (!document.hidden) {
      const raw = (now - last) / 1000;
      last = now;
      onFrame(raw);
    }
    id = requestAnimationFrame(loop);
  };
  id = requestAnimationFrame(loop);
  return () => {
    alive = false;
    cancelAnimationFrame(id);
    document.removeEventListener("visibilitychange", onVis);
  };
}
