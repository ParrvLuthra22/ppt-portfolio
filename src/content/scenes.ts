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
      /** One agent run; s/e are seconds on the trace timeline. k=1 marks the failing span. */
      spans: [
        { s: 0, e: 11.8, label: "agent.run", k: 0 },
        { s: 0.25, e: 1.6, label: "llm · plan", k: 0 },
        { s: 1.7, e: 3.5, label: "tool · search_docs", k: 0 },
        { s: 3.6, e: 5.1, label: "llm · read results", k: 0 },
        { s: 5.2, e: 8.0, label: "tool · fetch_url", k: 1 },
        { s: 8.1, e: 9.2, label: "tool · fetch_url · retry", k: 0 },
        { s: 9.3, e: 11.8, label: "llm · answer", k: 0 },
      ],
      timeoutPrefix: "timeout",
      /** Explore-mode card line: how long a span took. */
      durationLine: (seconds: number, failed: boolean) => `${seconds.toFixed(1)} s${failed ? "  ·  timeout" : ""}`,
      pending: "…",
      secondsUnit: "s",
      eval: {
        title: "EVAL  ·  RUN 0412",
        rows: [
          { label: "task success", value: "pass", alert: false },
          { label: "faithfulness", value: "0.82", alert: false },
          { label: "tool errors", value: "1, recovered", alert: true },
          { label: "latency", value: "11.8 s", alert: false },
        ],
      },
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
    anvilFooter: `${[...anvil.stack, anvil.facts[1]].join(SEP)}   ·   ${anvil.status}${SEP}${anvil.links[0].label}`,
  },

  upsosh: {
    marketLines: ["The events that never make", "it onto ticketing sites."],
    pricingEyebrow: "UPSOSH",
    pricingLines: ["Free to host.", "₹25 to book."],
    demo: {
      demo: true,
      /** Map pin labels, in the order the pins appear. */
      pins: ["RUN CLUB", "HOUSE PARTY", "COOKING CLASS", "COLLEGE SPEAKER NIGHT", "RUN CLUB", "HOUSE PARTY"],
      booking: {
        kicker: "RUN CLUB  ·  SUNDAY 6:30 AM",
        title: "Slow and social 5K",
        meta: "Hosted by a local run club  ·  24 spots left",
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

