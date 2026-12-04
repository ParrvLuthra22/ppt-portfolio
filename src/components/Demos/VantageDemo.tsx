"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { demos, ui } from "@/content";
import { vantageLive } from "@/demos/vantage/state";
import { fixedTrace, trace, type Trace } from "@/demos/vantage/trace";
import { DemoRoot } from "./DemoRoot";
import styles from "./Demos.module.css";

const copy = demos.vantage;
/** A replay plays the run at this many trace seconds per real second. */
const REPLAY_SPEED = 3;

const json = (v: unknown) => JSON.stringify(v, null, 2);

/** The latest span to have started by time t, ignoring the root run unless nothing else has. */
function spanAtHead(tr: Trace, t: number): number {
  let best = 0;
  tr.spans.forEach((s, i) => {
    const b = tr.spans[best];
    if (i > 0 && s && s.s <= t && (best === 0 || !b || s.s >= b.s)) best = i;
  });
  return best;
}

/** Vantage: scrub the trace, open a span's input and output, replay the run with the fix. */
export function VantageDemo() {
  const st = useSyncExternalStore(vantageLive.subscribe, vantageLive.get, vantageLive.get);
  const raf = useRef(0);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      vantageLive.reset();
    },
    [],
  );
  const tr = st.trace,
    head = st.head ?? tr.end,
    fixed = tr === fixedTrace;
  const span = st.selected !== null ? tr.spans[st.selected] : null;

  const stopReplay = () => {
    cancelAnimationFrame(raf.current);
    if (vantageLive.get().replaying) vantageLive.set({ replaying: false });
  };
  const replay = () => {
    stopReplay();
    const next = fixed ? trace : fixedTrace;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    vantageLive.set({ trace: next, head: reduced ? next.end : 0, replaying: !reduced, touched: true, selected: null });
    if (reduced) return;
    const t0 = performance.now();
    const tick = (now: number) => {
      const h = Math.min(next.end, ((now - t0) / 1000) * REPLAY_SPEED);
      vantageLive.set({ head: h, replaying: h < next.end });
      if (h < next.end) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const inspect = () => vantageLive.set({ selected: spanAtHead(tr, head), touched: true });

  const evalCard = st.touched && (
    <section className={styles.evalCard} aria-label={tr.eval.title}>
      <div className={styles.cardHead}>
        <h3>{tr.eval.title}</h3>
        <span className={styles.demoTag}>{ui.demoLabel}</span>
      </div>
      <dl aria-live="polite">
        {tr.eval.rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd className={r.alert && !st.replaying ? styles.alert : ""}>{st.replaying ? copy.running : r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  const spanCard = span && (
    <section className={styles.spanCard} aria-label={span.label}>
      <div className={styles.cardHead}>
        <h3>{span.label}</h3>
        <span className={styles.demoTag}>{ui.demoLabel}</span>
        <button type="button" className={styles.x} aria-label={copy.closeSpan} onClick={() => vantageLive.set({ selected: null })}>
          ×
        </button>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{copy.latency}</dt>
          <dd className={span.k ? styles.alert : ""}>
            {copy.ms(Math.round((span.e - span.s) * 1000))}
            {span.k ? `  ·  ${copy.timeout}` : ""}
          </dd>
        </div>
        <div>
          <dt>{copy.tokens}</dt>
          <dd>{span.tokens ? copy.tokensValue(span.tokens.in, span.tokens.out) : copy.noTokens}</dd>
        </div>
      </dl>
      <p className={styles.jsonLabel}>{copy.input}</p>
      <pre className={styles.json}>{json(span.input)}</pre>
      <p className={styles.jsonLabel}>{copy.output}</p>
      <pre className={styles.json}>{json(span.output)}</pre>
    </section>
  );

  return (
    <DemoRoot
      id="vantage"
      label={copy.label}
      title={copy.title}
      aside={
        (evalCard || spanCard) && (
          <div className={styles.side}>
            {spanCard}
            {evalCard}
          </div>
        )
      }
      dock={
        <>
          <div className={styles.scrub}>
            <input
              type="range"
              className={styles.range}
              min={0}
              max={tr.end}
              step={0.1}
              value={head}
              aria-label={copy.playhead}
              aria-valuetext={copy.playheadValue(head, tr.end)}
              aria-keyshortcuts="Enter"
              onChange={(e) => {
                stopReplay();
                vantageLive.set({ head: +e.target.value, touched: true });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  inspect();
                }
              }}
              style={{ ["--p" as string]: `${(head / tr.end) * 100}%` }}
            />
            <span className={styles.time} aria-hidden>
              {head.toFixed(1)} / {tr.end.toFixed(1)} s
            </span>
          </div>
          <div className={styles.row}>
            <p className={styles.small}>{copy.hint}</p>
            <button type="button" className={styles.ghost} onClick={inspect}>
              {copy.inspect}
            </button>
            <button type="button" className={styles.send} onClick={replay}>
              {fixed ? copy.replayOriginal : copy.replayFix}
            </button>
          </div>
        </>
      }
    />
  );
}
