"use client";
import { analytics } from "@/components/Analytics/events";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ui } from "@/content";
import { deckControls } from "@/engine/store";
import { titleId } from "./ids";
import styles from "./Work.module.css";

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';
const CLOSE_MS = 250;

/**
 * The project panel over the film (the intercepted /work/<slug> route). It
 * holds the film while open, traps focus, and closes with Esc, the close
 * button or a click on the dimmed scene. Closing goes back in history, so
 * the URL returns to the film and the browser's Back button does the same.
 */
export function PanelShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);

  /*
   * Hold the film while the panel is up and give focus back to what opened it.
   * With Cache Components, Next.js hides a route it leaves (React Activity)
   * rather than unmounting it: this runs again on every reopen, and the
   * cleanup on every close, so it also resets the closing animation.
   */
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    deckControls.current?.setPanel(true);
    return () => {
      deckControls.current?.setPanel(false);
      setClosing(false);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  // a new project in the same panel ("Next project"): back to the top, focus on the panel
  useEffect(() => {
    analytics.panelOpen(pathname.split("/").pop() ?? "");
    const el = panel.current;
    if (!el) return;
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
  }, [pathname]);

  const close = useCallback(() => {
    if (closing) return;
    setClosing(true);
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => router.back(), instant ? 0 : CLOSE_MS);
  }, [closing, router]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0],
      last = items[items.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div onKeyDown={onKeyDown}>
      <div className={`${styles.backdrop} ${closing ? styles.closing : ""}`} onClick={close} aria-hidden />
      <div
        ref={panel}
        className={`${styles.panel} ${closing ? styles.closing : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId(pathname.split("/").pop() ?? "")}
        tabIndex={-1}
        data-lenis-prevent
      >
        <div className={styles.panelBar}>
          <button type="button" className={styles.close} onClick={close} aria-label={ui.work.closeAria} title={ui.work.close}>
            <span aria-hidden>×</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
