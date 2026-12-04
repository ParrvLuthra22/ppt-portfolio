/*
 * The Vantage demo's agent run: every number the scene and the demo show.
 * All of it is illustrative (the deck tags it DEMO); none of it comes from a
 * real run. `trace` is the run the film plays; `fixedTrace` is the same run
 * replayed "with the fix": fetch_url succeeds on its first call.
 */

export type Json = string | number | boolean | null | readonly Json[] | { readonly [k: string]: Json };

export interface Span {
  readonly label: string;
  /** Start and end, in seconds on the trace timeline. */
  readonly s: number;
  readonly e: number;
  /** 1 marks the failing call. */
  readonly k: 0 | 1;
  /** Model calls only. */
  readonly tokens?: { readonly in: number; readonly out: number };
  readonly input: Json;
  readonly output: Json;
}

export interface EvalRow {
  readonly label: string;
  readonly value: string;
  /** Drawn in the warning colour. */
  readonly alert: boolean;
}

export interface Trace {
  /** One per row of the landscape, in row order; null where this run has no such span. */
  readonly spans: readonly (Span | null)[];
  readonly end: number;
  readonly eval: { readonly title: string; readonly rows: readonly EvalRow[] };
}

const QUESTION = "How do I rotate an API key?";
const DOC = "https://docs.example.com/settings/api-keys";
const ANSWER = "Open Settings → API keys, choose Rotate, then update every client that uses the old key within 24 hours.";

const run = (end: number, toolCalls: number) =>
  ({
    label: "agent.run",
    s: 0,
    e: end,
    k: 0,
    tokens: { in: 4482, out: 291 },
    input: { question: QUESTION },
    output: { answer: ANSWER, sources: [DOC], tool_calls: toolCalls },
  }) as const satisfies Span;

const plan = {
  label: "llm · plan",
  s: 0.25,
  e: 1.6,
  k: 0,
  tokens: { in: 812, out: 64 },
  input: { messages: 2, tools: ["search_docs", "fetch_url"] },
  output: { plan: ["search_docs", "read results", "fetch_url", "answer"] },
} as const satisfies Span;

const search = {
  label: "tool · search_docs",
  s: 1.7,
  e: 3.5,
  k: 0,
  input: { query: "rotate API key", limit: 3 },
  output: { results: 3, top: "settings/api-keys", score: 0.91 },
} as const satisfies Span;

const read = {
  label: "llm · read results",
  s: 3.6,
  e: 5.1,
  k: 0,
  tokens: { in: 1460, out: 41 },
  input: { summaries: 3 },
  output: { next: "fetch_url", url: DOC },
} as const satisfies Span;

const answer = (s: number, e: number) =>
  ({
    label: "llm · answer",
    s,
    e,
    k: 0,
    tokens: { in: 2210, out: 186 },
    input: { page_chars: 18432, question: QUESTION },
    output: { answer: ANSWER, cites: [DOC] },
  }) as const satisfies Span;

/** The run the film plays: fetch_url times out, the agent retries and recovers. */
export const trace: Trace = {
  spans: [
    run(11.8, 3),
    plan,
    search,
    read,
    {
      label: "tool · fetch_url",
      s: 5.2,
      e: 8.0,
      k: 1,
      input: { url: DOC, timeout_s: 2.8 },
      output: { error: "TimeoutError", after_s: 2.8 },
    },
    {
      label: "tool · fetch_url · retry",
      s: 8.1,
      e: 9.2,
      k: 0,
      input: { url: DOC, attempt: 2 },
      output: { status: 200, bytes: 18432 },
    },
    answer(9.3, 11.8),
  ],
  end: 11.8,
  eval: {
    title: "EVAL  ·  RUN 0412",
    rows: [
      { label: "task success", value: "pass", alert: false },
      { label: "faithfulness", value: "0.82", alert: false },
      { label: "tool errors", value: "1, recovered", alert: true },
      { label: "latency", value: "11.8 s", alert: false },
    ],
  },
};

/** Replayed with the fix: fetch_url answers first time, so there is no retry and the run ends 2.8 s sooner. */
export const fixedTrace: Trace = {
  spans: [
    run(9.0, 2),
    plan,
    search,
    read,
    {
      label: "tool · fetch_url",
      s: 5.2,
      e: 6.3,
      k: 0,
      input: { url: DOC, timeout_s: 2.8 },
      output: { status: 200, bytes: 18432 },
    },
    null,
    answer(6.5, 9.0),
  ],
  end: 9.0,
  eval: {
    title: "EVAL  ·  RUN 0413",
    rows: [
      { label: "task success", value: "pass", alert: false },
      { label: "faithfulness", value: "0.84", alert: false },
      { label: "tool errors", value: "0", alert: false },
      { label: "latency", value: "9.0 s", alert: false },
    ],
  },
};

/** When a failing call turns red: one second into it, as the film has always shown. */
export const FAIL_AFTER = 1.0;
