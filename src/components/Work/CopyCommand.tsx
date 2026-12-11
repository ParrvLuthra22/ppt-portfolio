"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ui } from "@/content";
import styles from "./Work.module.css";

const subscribe = () => () => {};

/** A command to select or copy. The text is in the server HTML; the button appears once it can work. */
export function CopyCommand({ command }: { command: string }) {
  const canCopy = useSyncExternalStore(subscribe, () => !!navigator.clipboard, () => false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = () =>
    navigator.clipboard.writeText(command).then(
      () => setCopied(true),
      // blocked by the browser: the text stays selectable
      () => setCopied(false),
    );

  return (
    <div className={styles.command}>
      <pre>
        <code>{command}</code>
      </pre>
      {canCopy && (
        <button type="button" onClick={copy} aria-label={ui.work.copyAria}>
          <span aria-live="polite">{copied ? ui.work.copied : ui.work.copy}</span>
        </button>
      )}
    </div>
  );
}
