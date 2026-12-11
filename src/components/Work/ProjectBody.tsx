import Link from "next/link";
import { nextProject, ui, type Project } from "@/content";
import { ArchitectureFlow } from "./ArchitectureFlow";
import { CopyCommand } from "./CopyCommand";
import { titleId } from "./ids";
import styles from "./Work.module.css";

/** A whole sentence reads as a paragraph; a fragment ("job ingestion") as a list item. */
const isSentence = (s: string) => /[.!?”’]$/.test(s.trim());

const linkKind = (href: string) => (new URL(href).hostname.endsWith("github.com") ? ui.work.github : ui.work.live);

/**
 * Everything the work page and the panel say about a project. Server-rendered
 * static HTML, so the standalone page works without JavaScript (the one client
 * piece is the copy button, and the command it copies is in the HTML).
 * Sections the content does not have are left out rather than filled in.
 */
export function ProjectBody({ project: p, variant }: { project: Project; variant: "panel" | "page" }) {
  const Title = variant === "page" ? "h1" : "h2";
  const meta = [p.period, p.status].filter(Boolean).join("  ·  ");
  const sentences = p.facts.filter(isSentence),
    fragments = p.facts.filter((f) => !isSentence(f));
  const next = nextProject(p.slug);
  const nextHref = `/work/${next.slug}`;
  const nextInner = (
    <>
      <span className={styles.label}>{ui.work.next}</span>
      <span className={styles.nextTitle}>
        {next.title} <span aria-hidden>→</span>
      </span>
    </>
  );

  return (
    <article className={`${styles.body} ${variant === "page" ? styles.bodyPage : ""}`}>
      <header className={styles.head}>
        {p.eyebrow && <p className={styles.eyebrow}>{p.eyebrow}</p>}
        <Title id={titleId(p.slug)} className={styles.title}>
          {p.title}
        </Title>
        <p className={styles.oneLiner}>{p.oneLiner}</p>
        {meta && <p className={styles.meta}>{meta}</p>}
      </header>

      {p.role && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.role}</h3>
          <p className={styles.text}>{p.role}</p>
        </section>
      )}

      {(sentences.length > 0 || fragments.length > 0) && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.whatItDoes}</h3>
          {sentences.map((f) => (
            <p key={f} className={styles.text}>
              {f}
            </p>
          ))}
          {fragments.length > 0 && (
            <ul className={styles.points}>
              {fragments.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {p.stats && p.stats.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.numbers}</h3>
          <dl className={styles.stats}>
            {p.stats.map((s) => (
              <div key={s.value}>
                <dt>{s.value}</dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {p.architecture && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.architecture}</h3>
          <ArchitectureFlow steps={p.architecture.steps} />
        </section>
      )}

      {p.stack.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.stack}</h3>
          <ul className={styles.chips}>
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      )}

      {p.install && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.install}</h3>
          <CopyCommand command={p.install} />
        </section>
      )}

      {p.links.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.label}>{ui.work.links}</h3>
          <ul className={styles.links}>
            {p.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener" aria-label={l.ariaLabel}>
                  <span className={styles.linkKind}>{l.kind ?? linkKind(l.href)}</span>
                  <span className={styles.linkUrl}>{l.label}</span>
                  <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className={styles.next} aria-label={ui.work.next}>
        {variant === "panel" ? (
          // swap the panel's project without adding history, so Back still closes the panel
          <Link href={nextHref} replace scroll={false} className={styles.nextLink}>
            {nextInner}
          </Link>
        ) : (
          // a full page load: a soft navigation from here would open the panel instead
          <a href={nextHref} className={styles.nextLink}>
            {nextInner}
          </a>
        )}
      </nav>
    </article>
  );
}
