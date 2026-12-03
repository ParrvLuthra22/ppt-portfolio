import type { Job } from "./types";

/* Copied exactly from the legacy Experience scene (JOBS array). */

export const hecta = {
  slug: "hecta",
  n: "01",
  company: "Hecta",
  subtitle: ["Frontend & Automation Engineer", "Internship"],
  // TODO(parrv): period — start and end dates of the Hecta internship.
  body: "Built the frontend and the automation behind it, taking over work the team used to do by hand.",
  metric: { value: 80, suffix: "%", label: "reduction in manual workflow" },
} as const satisfies Job;

export const mercor = {
  slug: "mercor",
  n: "02",
  company: "Mercor",
  subtitle: ["Paid project", "November 2026"],
  period: "November 2026",
  body: "Selected after an AI interview to record real working sessions: material used to train AI models on how people actually work.",
} as const satisfies Job;

export const tox21 = {
  slug: "tox21-research",
  n: "03",
  company: "Research",
  subtitle: ["Molecular toxicity prediction", "Tox21"],
  // TODO(parrv): period — when did the Tox21 research run?
  body: "Molecular fingerprints against graph neural networks, in a team guided by a professor from NIT Delhi. My part: the shared infrastructure, the evaluation harness and the XGBoost models.",
} as const satisfies Job;

export const jobs = [hecta, mercor, tox21] as const satisfies readonly Job[];
