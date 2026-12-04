"use client";
import { useEffect, useRef, useState } from "react";
import { demos } from "@/content";
import { matchIntent, type Intent } from "@/demos/vesper/intents";
import { resetVesperLive, vesperLive } from "@/demos/vesper/state";
import { DemoRoot } from "./DemoRoot";
import styles from "./Demos.module.css";

const copy = demos.vesper;
const TYPE_RATE = 38; // characters a second

/* SpeechRecognition isn't in every browser (or in TypeScript's DOM types): the slice the demo uses. */
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface RecognitionEvent {
  readonly results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;
const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

function replyFor(intent: Intent): string {
  switch (intent.kind) {
    case "greeting":
      return copy.replies.greeting;
    case "what":
      return copy.replies.what;
    case "who":
      return copy.replies.who;
    case "open":
      return intent.app ? copy.replies.open(intent.app) : copy.replies.openNothing;
    case "day":
      return copy.replies.day;
    case "music":
      return copy.replies.music;
    case "destructive":
      return copy.confirm(copy.targets[intent.target]);
    case "unknown":
      return copy.replies.unknown;
  }
}

/** "Talk to Vesper": a scripted exchange under the orb. Keyword intents, no network, no model. */
export function VesperDemo() {
  const [draft, setDraft] = useState("");
  const [said, setSaid] = useState("");
  const [reply, setReply] = useState("");
  const [typed, setTyped] = useState(0);
  const [pending, setPending] = useState<string | null>(null); // the Guardian is holding this action
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [Ctor] = useState(recognitionCtor);
  const [canSpeak] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window);
  const rec = useRef<Recognition | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const approveBtn = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);

  // the scene follows the demo; leaving the demo puts the orb back
  useEffect(
    () => () => {
      rec.current?.abort();
      if (canSpeak) speechSynthesis.cancel();
      resetVesperLive();
    },
    [canSpeak],
  );
  // the input and the Guardian's buttons swap places: carry focus across, so it never drops out of the demo
  useEffect(() => {
    vesperLive.guardian = pending !== null;
    if (!hadFocus.current) return;
    hadFocus.current = false;
    (pending ? approveBtn.current : input.current)?.focus();
  }, [pending]);
  useEffect(() => {
    vesperLive.listening = listening || draft.length > 0;
  }, [listening, draft]);

  // type the reply out while the orb speaks; read it aloud when the voice is on
  useEffect(() => {
    if (!reply) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0,
      done = false,
      talking = false;
    const t0 = performance.now();
    if (voice && canSpeak) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(reply.replace(/\(Demo:[^)]*\)/, ""));
      talking = true;
      u.onend = u.onerror = () => {
        talking = false;
      };
      speechSynthesis.speak(u);
    }
    const tick = (now: number) => {
      const n = reduced ? reply.length : Math.min(reply.length, Math.floor(((now - t0) / 1000) * TYPE_RATE));
      setTyped(n);
      if (n >= reply.length) done = true;
      vesperLive.speaking = !done || talking || (reduced && now - t0 < 900);
      if (!done || talking || (reduced && now - t0 < 900)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      vesperLive.speaking = false;
    };
  }, [reply, voice, canSpeak]);

  const answer = (text: string) => {
    setTyped(0);
    setReply(text);
  };
  const submit = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setSaid(t);
    setDraft("");
    const intent = matchIntent(t);
    hadFocus.current = !!document.activeElement?.closest("[data-demo]");
    setPending(intent.kind === "destructive" ? copy.targets[intent.target] : null);
    answer(replyFor(intent));
  };
  const decide = (yes: boolean) => {
    hadFocus.current = true;
    setPending(null);
    answer(yes ? copy.approved : copy.denied);
  };
  const toggleMic = () => {
    if (!Ctor) return;
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new Ctor();
    r.lang = navigator.language || "en-GB";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      const text = res[0].transcript;
      if (res.isFinal) submit(text);
      else setDraft(text);
    };
    r.onend = r.onerror = () => {
      setListening(false);
      rec.current = null;
    };
    rec.current = r;
    setListening(true);
    r.start();
  };

  const voiceToggle = canSpeak && (
    <button
      type="button"
      className={styles.voice}
      aria-pressed={voice}
      aria-label={copy.voiceAria}
      onClick={() => {
        if (voice) speechSynthesis.cancel();
        setVoice(!voice);
      }}
    >
      <span className={styles.voiceDot} aria-hidden />
      {voice ? copy.voiceOn : copy.voiceOff}
    </button>
  );

  const ask = (
    <form
      className={styles.ask}
      onSubmit={(e) => {
        e.preventDefault();
        submit(draft);
      }}
    >
      <input
        ref={input}
        className={styles.input}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={copy.placeholder}
        aria-label={copy.inputLabel}
        autoComplete="off"
        enterKeyHint="send"
      />
      {Ctor && (
        <button
          type="button"
          className={`${styles.icon} ${listening ? styles.iconOn : ""}`}
          onClick={toggleMic}
          aria-pressed={listening}
          aria-label={listening ? copy.micStop : copy.micStart}
          title={listening ? copy.micStop : copy.micStart}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
          </svg>
        </button>
      )}
      <button type="submit" className={styles.send} disabled={!draft.trim()}>
        {copy.send}
      </button>
    </form>
  );

  // the Guardian waits for an answer instead of the input
  const guardian = pending && (
    <div className={styles.guardian}>
      <p className={styles.chip}>
        <i aria-hidden />
        {copy.guardianChip(pending)}
      </p>
      <div className={styles.decide}>
        <button ref={approveBtn} type="button" className={styles.approve} onClick={() => decide(true)}>
          {copy.approve}
        </button>
        <button type="button" className={styles.ghost} onClick={() => decide(false)}>
          {copy.deny}
        </button>
      </div>
    </div>
  );

  return (
    <DemoRoot
      id="vesper"
      label={copy.label}
      title={copy.title}
      tools={voiceToggle}
      dock={
        <>
          <div className={styles.exchange}>
            {said ? (
              <>
                <p className={styles.said}>
                  <span className={styles.who}>{copy.you}</span>
                  {said}
                </p>
                <p className={`${styles.who} ${pending ? styles.whoWarn : ""}`}>{copy.agent}</p>
                <p className={styles.reply} aria-hidden>
                  {reply.slice(0, typed)}
                  {typed < reply.length && <span className={styles.caret} />}
                </p>
                <p className={styles.sr} aria-live="polite">
                  {reply}
                </p>
              </>
            ) : (
              <p className={styles.hint}>{copy.hint}</p>
            )}
          </div>
          {guardian || ask}
        </>
      }
    />
  );
}
