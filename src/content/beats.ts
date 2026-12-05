import { jobs } from "./experience";
import { profile } from "./profile";
import { anvil, drishti, friday, mmas, upsosh, vantage, vesper, wallProjects } from "./projects";
import { scenes, SEP } from "./scenes";
import type { ChapterId, Stat } from "./types";
import { ui } from "./ui";

/*
 * What each beat shows, as one line of text, for the screen-reader live
 * region over the canvas. Built only from the copy the scenes draw, so it
 * never says anything the film doesn't. One entry per beat, in order.
 */

const stats = (list: readonly Stat[]) => list.map((s) => `${s.value}, ${s.label}`).join(". ");
const demo = (s: string) => `${ui.demoLabel}: ${s}`;
const c = scenes;

export const beatText = {
  intro: [`${profile.name}. ${profile.headline}`, `${c.intro.tagline} ${c.intro.footer}`],
  drishti: [
    `${drishti.title}. ${drishti.oneLiner}`,
    drishti.facts[0],
    `${drishti.facts[1]} ${c.drishti.headlineStat.value}, ${c.drishti.headlineStat.label}.`,
    stats(c.drishti.rows),
  ],
  vantage: [
    `${vantage.title}. ${vantage.oneLiner} ${vantage.facts[0]}`,
    `${vantage.facts[1]} ${c.vantage.failureLines.join(" ")}`,
    vantage.facts[2],
    stats(vantage.stats),
  ],
  vesper: [
    `${vesper.title}. ${vesper.oneLiner}`,
    demo(`${c.vesper.demo.userLabel}: ${c.vesper.demo.user} ${c.vesper.demo.agentLabel}: ${c.vesper.demo.agent}`),
    `${c.vesper.guardianLines.join(" ")} ${vesper.facts[0]}`,
    stats(c.vesper.stack),
    `${friday.title}. ${friday.oneLiner} ${friday.facts[0]} ${friday.facts[1]}`,
  ],
  agents: [
    c.agents.headlineLines.join(" "),
    `${mmas.title}. ${mmas.oneLiner} ${mmas.facts[0]}`,
    `${anvil.title}. ${anvil.oneLiner} ${anvil.facts[0]}`,
  ],
  upsosh: [
    `${upsosh.title}. ${upsosh.oneLiner} ${upsosh.facts[0]}`,
    `${c.upsosh.marketLines.join(" ")} ${upsosh.facts[1]}`,
    `${c.upsosh.pricingLines.join(" ")} ${upsosh.facts[2]}`,
  ],
  experience: jobs.map((j) => {
    const m = "metric" in j && j.metric ? ` ${j.metric.value}${j.metric.suffix} ${j.metric.label}.` : "";
    return `${j.company}. ${j.subtitle.join(SEP)}. ${j.body}${m}`;
  }),
  // two cards per camera stop; the title rides on the first, the outro on the last
  wall: [0, 1, 2, 3, 4].map((b) => {
    const cards = wallProjects
      .slice(b * 2, b * 2 + 2)
      .map((p) => `${p.title}: ${p.oneLiner}`)
      .join(" ");
    if (b === 0) return `${c.wall.title} ${c.wall.lead} ${cards}`;
    if (b === 4) return `${cards} ${c.wall.outro} ${profile.github.label}`;
    return cards;
  }),
  contact: [
    `${profile.stats.projects} ${c.contact.projectsCaption}`,
    `${c.contact.hackathonsLine} ${c.contact.hackathonRecord}`,
    `${c.contact.motto.line} ${c.contact.motto.translation} ${c.contact.footer}`,
  ],
} as const satisfies Record<ChapterId, readonly string[]>;
