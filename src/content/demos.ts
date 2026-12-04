import { profile } from "./profile";
import { vesper } from "./projects";
import { scenes } from "./scenes";

/*
 * Copy for the scripted mini-demos (P08). Nothing here is a real result:
 * every demo carries a visible DEMO tag, and nothing calls an API.
 */
export const demos = {
  /** Shared chrome. */
  focusKey: "D",
  leaveKey: "Esc",
  focusHint: "D to try it",
  leaveHint: "Esc to leave",

  vesper: {
    title: "Talk to Vesper",
    label: "Talk to Vesper, a scripted demo",
    placeholder: "Say something to Vesper",
    inputLabel: "Message for Vesper",
    send: "Send",
    micStart: "Speak to Vesper",
    micStop: "Stop listening",
    voiceOn: "Voice on",
    voiceOff: "Voice off",
    voiceAria: "Read Vesper's replies aloud",
    you: scenes.vesper.demo.userLabel,
    agent: scenes.vesper.demo.agentLabel,
    hint: "Try “open Safari”, “summarise my day” or “clear my Downloads”.",
    approve: "Approve",
    deny: "Deny",
    approved: "Done. (Demo: nothing was deleted.)",
    denied: "Understood, I’ll leave it.",
    /** What a destructive request would do, by what it names. */
    targets: {
      downloads: "delete 214 files in ~/Downloads",
      trash: "empty the Trash",
      desktop: "clear everything on your Desktop",
      files: "delete those files",
    },
    confirm: (action: string) => `That would ${action}. Shall I proceed?`,
    guardianChip: (action: string) => `GUARDIAN  ·  ${action}  ·  waiting for your yes`,
    replies: {
      greeting: "Hello. What can I do for you?",
      what: `${vesper.oneLiner} I plan with tool calls, and nothing risky runs without your yes.`,
      who: `${profile.name} built me.`,
      open: (app: string) => `Opening ${app}. (Demo: nothing was opened.)`,
      openNothing: "Which app shall I open?",
      day: "Three things today: a stand-up at ten, a design review at two, and the gym at seven.",
      music: "Playing something to focus to. (Demo: nothing is playing.)",
      unknown: "That one is beyond this demo. Try asking me to open an app, summarise your day or clear your Downloads.",
    },
  },

  upsosh: {
    title: "Book a spot",
    label: "upSosh booking, a scripted demo",
    guests: "Guests",
    guestCount: (n: number) => `${n} ${n === 1 ? "guest" : "guests"}`,
    hosting: "Hosting",
    hostingValue: "free",
    fee: "Booking fee",
    /** The real rule: one flat fee per booking, whatever the number of guests. */
    feeValue: "₹25, flat per booking",
    amount: 25,
    total: "Total",
    money: (n: number) => `₹${n}`,
    pay: "Pay with Razorpay",
    checkout: {
      title: "Checkout",
      label: "Demo checkout",
      note: "A pretend checkout: no payment is taken and nothing is booked.",
      method: "Pay with",
      methods: ["UPI", "Card", "Netbanking"],
      pay: (n: number) => `Pay ₹${n}`,
      cancel: "Cancel",
      processing: "Processing…",
    },
    done: "Booked. See you Sunday.",
    doneNote: "(Demo: nothing was booked or charged.)",
    again: "Book again",
  },

  vantage: {
    title: "Replay the trace",
    label: "Vantage trace, a scripted demo",
    playhead: "Playhead",
    playheadValue: (s: number, end: number) => `${s.toFixed(1)} s of ${end.toFixed(1)} s`,
    hint: "Drag the playhead, or click a span.",
    inspect: "Inspect span",
    replayFix: "Replay with fix",
    replayOriginal: "Replay original",
    latency: "Latency",
    ms: (ms: number) => `${ms.toLocaleString("en-GB")} ms`,
    tokens: "Tokens",
    tokensValue: (i: number, o: number) => `${i.toLocaleString("en-GB")} in  ·  ${o.toLocaleString("en-GB")} out`,
    noTokens: "none (a tool call)",
    timeout: "timeout",
    input: "Input",
    output: "Output",
    closeSpan: "Close span",
    running: "…",
  },
} as const;
