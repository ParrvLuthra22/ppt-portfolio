import { trace } from "@/demos/vantage/trace";
import { jobs } from "./experience";
import { profile } from "./profile";
import { anvil, drishti, mmas, vantage, vesper } from "./projects";
import type { ChapterId } from "./types";

/*
 * Scene-only copy: display headlines broken into the lines the deck sets them
 * on, HUD labels, and illustrative UI values. Composite lines are built from
 * the canonical fields in projects/profile/experience so no fact is written twice.
 *
 * Everything under a `demo` key is illustrative, not a real result: per
 * CLAUDE.md it must render with a visible DEMO label.
 */

/** Separator the deck uses between items on one line. */
export const SEP = "  ·  ";

const { stats, motto, contact } = profile;

/** Drishti's monitors are CAM 01, CAM 02...; the focus feed is CAM 04. */
const camTitle = (n: number) => `CAM ${String(n).padStart(2, "0")}`;
const FOCUS_CAM = 4;

/** The upSosh booking demo's events, one per kind of map pin. Illustrative, and all on a Sunday. */
const upsoshEvents = {
  "RUN CLUB": { kicker: "RUN CLUB  ·  SUNDAY 6:30 AM", title: "Slow and social 5K", meta: "Hosted by a local run club  ·  24 spots left" },
  "HOUSE PARTY": { kicker: "HOUSE PARTY  ·  SUNDAY 8 PM", title: "Rooftop records night", meta: "Hosted by a neighbour  ·  12 spots left" },
  "COOKING CLASS": { kicker: "COOKING CLASS  ·  SUNDAY 11 AM", title: "Pasta from scratch", meta: "Hosted in a home kitchen  ·  8 spots left" },
  "COLLEGE SPEAKER NIGHT": { kicker: "SPEAKER NIGHT  ·  SUNDAY 6 PM", title: "Founders on campus", meta: "Hosted by a student society  ·  40 spots left" },
} as const;

export const scenes = {
  intro: {
    tagline: "What follows is the work, running live. Not screenshots of it.",
    footer: [profile.education, profile.currentRole, profile.location].join(SEP),
  },

  drishti: {
    headlineStat: drishti.stats[0],
    rows: drishti.stats.slice(1),
    demo: {
      demo: true,
      camera: `${camTitle(FOCUS_CAM)}  ·  PLAZA, NORTH GATE`,
      focusCamera: FOCUS_CAM,
      trackPrefix: "ID",
      /** The two tracked people who fight on the focus feed. */
      fighters: [
        { id: 7, confidence: "0.94" },
        { id: 12, confidence: "0.91" },
      ],
      detection: "VIOLENCE  0.91",
      alert: "ALERT  ·  fight detected  ·  risk: high  ·  operator notified",
      /** Explore-mode card title for camera number n. */
      monitorTitle: camTitle,
      /** Explore-mode live line: the simulated people on that feed. */
      liveLine: (count: number, ids: readonly number[]) =>
        `${count} ${count === 1 ? "person" : "people"} tracked${count ? `  ·  ID ${ids.map((i) => String(i).padStart(2, "0")).join(", ")}` : ""}`,
    },
  },

  vantage: {
    failureLines: ["When a tool fails, you see where,", "and what the agent did next."],
    demo: {
      demo: true,
      /** The agent run the film plays; every number lives in src/demos/vantage/trace.ts. */
      trace,
      timeoutPrefix: "timeout",
      /** Explore-mode card line: how long a span took. */
      durationLine: (seconds: number, failed: boolean) => `${seconds.toFixed(1)} s${failed ? "  ·  timeout" : ""}`,
      pending: "…",
      secondsUnit: "s",
    },
    sdkName: vantage.stats[1].value,
  },

  vesper: {
    guardianLines: ["Nothing destructive", "runs without a yes."],
    stackEyebrow: "HOW VESPER IS BUILT",
    stack: vesper.stats,
    demo: {
      demo: true,
      userLabel: "YOU",
      user: "Vesper, clear out my Downloads folder.",
      agentLabel: "VESPER",
      agent: "Of course. That would delete 214 files. Shall I proceed?",
      guardian: "GUARDIAN  ·  delete 214 files in ~/Downloads  ·  waiting for your yes",
    },
  },

  agents: {
    headlineLines: ["Agents that check", "each other’s work."],
    mmasStackLine: mmas.stack.join(SEP),
    anvilFooter: [[...anvil.stack, anvil.facts[1]].filter(Boolean).join(SEP), [anvil.status, anvil.links[0]?.label].filter(Boolean).join(SEP)].filter(Boolean).join("   ·   "),
  },

  upsosh: {
    marketLines: ["The events that never make", "it onto ticketing sites."],
    pricingEyebrow: "UPSOSH",
    pricingLines: ["Free to host.", "₹25 to book."],
    demo: {
      demo: true,
      /** Map pin labels, in the order the pins appear. */
      pins: ["RUN CLUB", "HOUSE PARTY", "COOKING CLASS", "COLLEGE SPEAKER NIGHT", "RUN CLUB", "HOUSE PARTY"],
      /** The booking demo's events, by pin label. */
      events: upsoshEvents,
      booking: {
        ...upsoshEvents["RUN CLUB"],
        rows: [
          { label: "Hosting", value: "free" },
          { label: "Booking fee", value: "₹25 flat" },
        ],
        cta: "Pay with Razorpay",
        done: "Booked. See you Sunday.",
      },
    },
  },

  experience: {
    eyebrow: (n: string) => `EXPERIENCE${SEP}${n} / ${String(jobs.length).padStart(2, "0")}`,
  },

  wall: {
    title: "And the rest.",
    lead: `${stats.projectsInWords} projects so far. A few more of them:`,
    outro: "Everything else is on GitHub.",
    githubLine: `${profile.github.label}  →`,
    githubLink: { href: profile.github.href, label: "GitHub profile" },
  },

  contact: {
    projectsCaption: "projects built.",
    hackathonsLine: `${stats.hackathons} hackathons.`,
    hackathonRecord: `${stats.hackathonResults.every}. ${stats.hackathonResults.innowave}; ${stats.hackathonResults.codeGenesis}.`,
    motto,
    links: contact.links,
    /** Explore mode: one pillar per project; the red ones are hackathon builds. */
    hotspots: {
      hackathon: { title: "Hackathon", body: `One of ${stats.hackathons} hackathons. ${stats.hackathonResults.every}.` },
      project: { title: "Project", body: `One of ${stats.projects} projects built.` },
    },
    footer: `${contact.availability}${SEP}${profile.location}`,
  },
} as const satisfies Record<ChapterId, object>;

