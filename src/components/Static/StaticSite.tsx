import Link from "next/link";
import { chapters, getProject, jobs, profile, scenes, SEP, ui, wallProjects, type ChapterId, type Project } from "@/content";
import { LiteBar, LiteNote } from "./LiteBar";
import styles from "./Static.module.css";

/** Section ids: "read-" keeps them apart from the film's #chapter hashes. */
export const readId = (id: ChapterId) => `read-${id}`;

const isSentence = (s: string) => /[.!?”’]$/.test(s.trim());

/** One project as the static version tells it: what it is, the facts, the numbers, a link to its page. */
function ProjectSummary({ p }: { p: Project }) {
  const sentences = p.facts.filter(isSentence);
  return (
    <article className={styles.project} aria-labelledby={`read-p-${p.slug}`}>
      {p.eyebrow && <p className={styles.eyebrow}>{p.eyebrow}</p>}
      <h3 id={`read-p-${p.slug}`} className={styles.projectTitle}>
        <Link href={`/work/${p.slug}`}>{p.title}</Link>
      </h3>
      <p className={styles.lede}>{p.oneLiner}</p>
      {sentences.map((f) => (
        <p key={f} className={styles.text}>
          {f}
        </p>
      ))}
      {p.stats && p.stats.length > 0 && (
        <dl className={styles.stats} aria-label={ui.lite.numbers}>
          {p.stats.map((s) => (
            <div key={s.label}>
              <dt>{s.value}</dt>
              <dd>{s.label}</dd>
            </div>
          ))}
        </dl>
      )}
      {p.stack.length > 0 && (
        <p className={styles.stack}>
          <span>{ui.lite.stack}</span> {p.stack.join(SEP)}
        </p>
      )}
      <p className={styles.more}>
        <Link href={`/work/${p.slug}`}>
          {ui.lite.projectPage(p.title)} <span aria-hidden>→</span>
        </Link>
      </p>
    </article>
  );
}

const projectsOf = (id: ChapterId): Project[] =>
  (chapters.find((c) => c.id === id)?.items ?? []).map((s) => getProject(s)).filter((p): p is Project => !!p);

/**
 * The whole portfolio as plain, server-rendered HTML: the same chapters as
 * the film, in the same order, every word from src/content. It is what
 * search engines and screen readers get, and what shows without JavaScript,
 * without WebGL 2, with Save-Data on or when the film runs too slowly. While
 * the film plays it is hidden visually, never removed.
 */
export function StaticSite() {
  const c = scenes;
  const featured = chapters.filter((ch) => !["intro", "experience", "wall", "contact"].includes(ch.id));
  const leads: Partial<Record<ChapterId, readonly string[]>> = {
    vantage: [c.vantage.failureLines.join(" ")],
    vesper: [c.vesper.guardianLines.join(" ")],
    agents: [c.agents.headlineLines.join(" ")],
    upsosh: [c.upsosh.marketLines.join(" "), c.upsosh.pricingLines.join(" ")],
  };
  return (
    <main id="read" className={styles.static} aria-label={ui.lite.label}>
      <LiteBar />
      <LiteNote />
      <header className={styles.intro} id={readId("intro")}>
        <h1 className={styles.name}>{profile.name}</h1>
        <p className={styles.headline}>{profile.headline}</p>
        <p className={styles.tagline}>{c.intro.tagline}</p>
        <p className={styles.facts}>{[profile.year, c.intro.footer].join(SEP)}</p>
        <nav aria-label={ui.lite.contents} className={styles.toc}>
          <ol>
            {chapters
              .filter((ch) => ch.id !== "intro")
              .map((ch) => (
                <li key={ch.id}>
                  <a href={`#${readId(ch.id)}`}>{ch.label}</a>
                </li>
              ))}
          </ol>
        </nav>
      </header>

      {featured.map((ch) => (
        <section key={ch.id} id={readId(ch.id)} className={styles.chapter} aria-labelledby={`${readId(ch.id)}-h`}>
          <h2 id={`${readId(ch.id)}-h`} className={styles.chapterTitle}>
            {ch.label}
          </h2>
          {leads[ch.id]?.map((l) => (
            <p key={l} className={styles.chapterLead}>
              {l}
            </p>
          ))}
          {projectsOf(ch.id).map((p) => (
            <ProjectSummary key={p.slug} p={p} />
          ))}
        </section>
      ))}

      <section id={readId("experience")} className={styles.chapter} aria-labelledby={`${readId("experience")}-h`}>
        <h2 id={`${readId("experience")}-h`} className={styles.chapterTitle}>
          {chapters.find((ch) => ch.id === "experience")?.label}
        </h2>
        {jobs.map((j) => (
          <article key={j.slug} className={styles.project}>
            <h3 className={styles.projectTitle}>{j.company}</h3>
            <p className={styles.lede}>{j.subtitle.join(SEP)}</p>
            <p className={styles.text}>{j.body}</p>
            {"metric" in j && j.metric && (
              <dl className={styles.stats}>
                <div>
                  <dt>
                    {j.metric.value}
                    {j.metric.suffix}
                  </dt>
                  <dd>{j.metric.label}</dd>
                </div>
              </dl>
            )}
          </article>
        ))}
      </section>

      <section id={readId("wall")} className={styles.chapter} aria-labelledby={`${readId("wall")}-h`}>
        <h2 id={`${readId("wall")}-h`} className={styles.chapterTitle}>
          {c.wall.title}
        </h2>
        <p className={styles.chapterLead}>{c.wall.lead}</p>
        <ul className={styles.wall}>
          {wallProjects.map((p) => (
            <li key={p.slug}>
              <p className={styles.eyebrow}>{p.wall.tag}</p>
              <h3 className={styles.cardTitle}>
                <Link href={`/work/${p.slug}`}>{p.title}</Link>
              </h3>
              <p className={styles.text}>{p.oneLiner}</p>
              <p className={styles.stack}>{p.wall.footer}</p>
            </li>
          ))}
        </ul>
        <p className={styles.chapterLead}>
          {c.wall.outro} <a href={profile.github.href}>{profile.github.label}</a>
        </p>
      </section>

      <footer id={readId("contact")} className={styles.chapter} aria-labelledby={`${readId("contact")}-h`}>
        <h2 id={`${readId("contact")}-h`} className={styles.chapterTitle}>
          {chapters.find((ch) => ch.id === "contact")?.label}
        </h2>
        <p className={styles.chapterLead}>
          {profile.stats.projects} {c.contact.projectsCaption} {c.contact.hackathonsLine}
        </p>
        <p className={styles.text}>{c.contact.hackathonRecord}</p>
        <p className={styles.motto} lang="hi-Latn">
          {c.contact.motto.line}
        </p>
        <p className={styles.text}>{c.contact.motto.translation}</p>
        <ul className={styles.contact}>
          {c.contact.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} aria-label={l.ariaLabel} data-contact>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <p className={styles.stack}>{c.contact.footer}</p>
      </footer>
    </main>
  );
}
