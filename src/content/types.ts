/**
 * Content model. Every word of copy and every project fact lives in
 * src/content/; scenes and components import it and never hard-code text.
 * Arrays are readonly so content can be declared `as const` and indexed safely.
 */

export interface Link {
  readonly label: string;
  readonly href: string;
  /** What the link is, where "GitHub" or "Live" would not say it. */
  readonly kind?: string;
  /** Accessible name when the visible label is not descriptive enough. */
  readonly ariaLabel?: string;
}

/** A big number or short value with a caption under it. */
export interface Stat {
  readonly value: string;
  readonly label: string;
}

export interface Hotspot {
  readonly title: string;
  readonly body: string;
  /** Illustrative value, not a real result: must render with a visible DEMO label. */
  readonly demo?: boolean;
}

export interface Project {
  readonly slug: string;
  readonly title: string;
  /** Small mono kicker above the title. */
  readonly eyebrow: string;
  readonly oneLiner: string;
  readonly role?: string;
  readonly period?: string;
  readonly status?: string;
  readonly stack: readonly string[];
  readonly links: readonly Link[];
  /** A shell command that installs it, shown as a copyable block on the work page and panel. */
  readonly install?: string;
  /** Exact sentences from the deck, in the order the deck shows them. */
  readonly facts: readonly string[];
  readonly architecture?: { readonly steps: readonly string[] };
  readonly hotspots?: Readonly<Record<string, Hotspot>>;
  /** Headline numbers shown as a stack (value over caption). */
  readonly stats?: readonly Stat[];
  /** Card copy for projects shown on the "More work" wall. */
  readonly wall?: { readonly tag: string; readonly footer: string };
}

export interface Job {
  readonly slug: string;
  /** Display index, e.g. "01". */
  readonly n: string;
  readonly company: string;
  /** Parts of the line under the company name, joined with " · " on screen. */
  readonly subtitle: readonly string[];
  readonly period?: string;
  readonly body: string;
  /** Headline metric, counted up on screen. */
  readonly metric?: { readonly value: number; readonly suffix: string; readonly label: string };
}

export type ChapterId =
  | "intro"
  | "drishti"
  | "vantage"
  | "vesper"
  | "agents"
  | "upsosh"
  | "experience"
  | "wall"
  | "contact";

export interface Chapter {
  readonly id: ChapterId;
  /** Label used in the progress bar and speaker-notes footer. */
  readonly label: string;
  /** Slugs of the projects or jobs this chapter presents. */
  readonly items: readonly string[];
}

export interface Contact {
  readonly email: string;
  readonly links: readonly Link[];
  readonly availability: string;
}
