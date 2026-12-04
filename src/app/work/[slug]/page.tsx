import Link from "next/link";
import { notFound } from "next/navigation";
import { workMetadata, workParams } from "@/components/Work/metadata";
import { ProjectBody } from "@/components/Work/ProjectBody";
import styles from "@/components/Work/Work.module.css";
import { chapterOf, getProject, ui } from "@/content";

export const generateStaticParams = workParams;

export function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  return workMetadata(params);
}

/** A project on its own: static HTML, no WebGL, readable with JavaScript off. */
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const chapter = chapterOf(project.slug);
  return (
    <main className={styles.page}>
      <div className={styles.pageBar}>
        <Link href="/" className={styles.home}>
          {ui.work.home}
        </Link>
        {/* a full page load: the film starts fresh at this project's chapter */}
        <a href={chapter === "intro" ? "/" : `/#${chapter}`} className={styles.watch}>
          <span aria-hidden>▶</span>
          {ui.work.watch}
        </a>
      </div>
      <ProjectBody project={project} variant="page" />
    </main>
  );
}
