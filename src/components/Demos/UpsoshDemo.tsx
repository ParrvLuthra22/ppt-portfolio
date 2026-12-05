"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { demos, scenes, ui } from "@/content";
import { upsoshLive } from "@/demos/upsosh/state";
import { DemoRoot } from "./DemoRoot";
import styles from "./Demos.module.css";

const copy = demos.upsosh;
const events = scenes.upsosh.demo.events;
type EventType = keyof typeof events;
const GUESTS = [1, 2, 3, 4] as const;
/** How long the pretend checkout "processes" a payment. */
const PROCESS_MS = 900;

type Step = "card" | "sheet" | "processing" | "done";

/** upSosh: the booking card made real. Pick guests, pay through a pretend checkout, watch the pin burst. */
export function UpsoshDemo() {
  const st = useSyncExternalStore(upsoshLive.subscribe, upsoshLive.get, upsoshLive.get);
  const ev = events[st.event as EventType] ?? events["RUN CLUB"];
  const [guests, setGuests] = useState(1);
  const [method, setMethod] = useState(0);
  const [step, setStep] = useState<Step>("card");
  const firstGuest = useRef<HTMLInputElement>(null);
  const payBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const againBtn = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const ids = useId();

  // the scene stops drawing its own card while this one is up; everything resets on the way out
  useEffect(() => {
    upsoshLive.set({ mounted: true });
    return () => {
      clearTimeout(timer.current);
      upsoshLive.reset();
    };
  }, []);

  // Explore's Book button: a fresh card for that event, with focus in it (also when the button is what brought the card up)
  const handled = useRef(0);
  useEffect(() => {
    if (st.request === handled.current) return;
    handled.current = st.request;
    clearTimeout(timer.current);
    setStep("card");
    setGuests(1);
    const r = requestAnimationFrame(() => firstGuest.current?.focus());
    return () => cancelAnimationFrame(r);
  }, [st.request]);

  // focus follows the step, so it never drops out of the demo
  const moveFocus = useRef(false);
  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    if (step === "sheet") sheet.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    else if (step === "card") payBtn.current?.focus();
    else if (step === "done") againBtn.current?.focus();
  }, [step]);
  const go = (next: Step) => {
    moveFocus.current = !!document.activeElement?.closest("[data-demo]");
    setStep(next);
  };

  const pay = () => {
    go("processing");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(
      () => {
        moveFocus.current = true;
        setStep("done");
        // the particle burst is decoration: skipped with reduced motion
        if (!reduced) upsoshLive.set({ burstAt: performance.now() });
      },
      reduced ? 0 : PROCESS_MS,
    );
  };

  // the sheet is modal inside the demo: Esc closes it, Tab stays in it
  const sheetKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (step === "sheet") go("card");
      return;
    }
    if (e.key !== "Tab" || !sheet.current) return;
    const f = [...sheet.current.querySelectorAll<HTMLElement>("input:checked,button:not([disabled])")];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) {
      e.preventDefault();
      f[e.shiftKey ? f.length - 1 : 0]?.focus();
    }
  };

  const open = step === "sheet" || step === "processing";

  return (
    <DemoRoot
      id="upsosh"
      label={copy.label}
      title={copy.title}
      dock={
        <>
          <div className={styles.booking} inert={open}>
            <p className={styles.kicker}>{ev.kicker}</p>
            <h3 className={styles.event}>{ev.title}</h3>
            <p className={styles.meta}>{ev.meta}</p>
            <form
              className={styles.rows}
              onSubmit={(e) => {
                e.preventDefault();
                if (step === "card") go("sheet");
              }}
            >
              <fieldset className={styles.guests} disabled={step !== "card"}>
                <legend>{copy.guests}</legend>
                <div className={styles.seg} role="presentation">
                  {GUESTS.map((n, i) => (
                    <label key={n} className={guests === n ? styles.segOn : ""}>
                      <input
                        ref={i === 0 ? firstGuest : undefined}
                        type="radio"
                        name={`${ids}-guests`}
                        value={n}
                        checked={guests === n}
                        onChange={() => setGuests(n)}
                        aria-label={copy.guestCount(n)}
                      />
                      <span aria-hidden>{n}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <dl className={styles.lines}>
                <div>
                  <dt>{copy.hosting}</dt>
                  <dd>{copy.hostingValue}</dd>
                </div>
                <div>
                  <dt>{copy.fee}</dt>
                  <dd>{copy.feeValue}</dd>
                </div>
                <div className={styles.totalLine}>
                  <dt>
                    {copy.total} <span className={styles.small2}>· {copy.guestCount(guests)}</span>
                  </dt>
                  <dd>{copy.money(copy.amount)}</dd>
                </div>
              </dl>
              {step === "done" ? (
                <div className={styles.booked} role="status">
                  <p className={styles.bookedLine}>{copy.done}</p>
                  <p className={styles.bookedNote}>{copy.doneNote}</p>
                  <button
                    ref={againBtn}
                    type="button"
                    className={styles.ghost}
                    onClick={() => {
                      setGuests(1);
                      moveFocus.current = false;
                      setStep("card");
                      requestAnimationFrame(() => firstGuest.current?.focus());
                    }}
                  >
                    {copy.again}
                  </button>
                </div>
              ) : (
                <button ref={payBtn} type="submit" className={styles.payBtn} disabled={step !== "card"}>
                  {copy.pay}
                </button>
              )}
            </form>
          </div>
          {open && (
            <div
              ref={sheet}
              className={styles.sheet}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${ids}-checkout`}
              onKeyDown={sheetKeys}
            >
              <div className={styles.cardHead}>
                <h3 id={`${ids}-checkout`}>{copy.checkout.title}</h3>
                <span className={styles.demoTag}>{ui.demoLabel}</span>
              </div>
              <p className={styles.sheetNote}>{copy.checkout.note}</p>
              <dl className={styles.lines}>
                <div>
                  <dt>{ev.title}</dt>
                  <dd>{copy.guestCount(guests)}</dd>
                </div>
                <div className={styles.totalLine}>
                  <dt>{copy.total}</dt>
                  <dd>{copy.money(copy.amount)}</dd>
                </div>
              </dl>
              <fieldset className={styles.methods} disabled={step !== "sheet"}>
                <legend>{copy.checkout.method}</legend>
                {copy.checkout.methods.map((m, i) => (
                  <label key={m} className={method === i ? styles.methodOn : ""}>
                    <input type="radio" name={`${ids}-method`} checked={method === i} onChange={() => setMethod(i)} />
                    {m}
                  </label>
                ))}
              </fieldset>
              <div className={styles.sheetActions}>
                <button type="button" className={styles.ghost} onClick={() => go("card")} disabled={step !== "sheet"}>
                  {copy.checkout.cancel}
                </button>
                {/* stays enabled while processing: disabling it would drop focus out of the demo */}
                <button type="button" className={styles.payBtn} onClick={() => step === "sheet" && pay()} aria-disabled={step !== "sheet"} aria-live="polite">
                  {step === "processing" ? copy.checkout.processing : copy.checkout.pay(copy.amount)}
                </button>
              </div>
            </div>
          )}
        </>
      }
    />
  );
}
