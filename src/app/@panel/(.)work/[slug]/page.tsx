import { notFound } from "next/navigation";
import { workMetadata, workParams } from "@/components/Work/metadata";
import { ProjectBody } from "@/components/Work/ProjectBody";
import { getProject } from "@/content";

export const generateStaticParams = workParams;

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return workMetadata(params);
}

/** /work/<slug> opened from inside the film: the same content, as a panel over the canvas. */
export default async function WorkPanel({ params }: { params: Promise<{ slug: string }> }) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  return <ProjectBody project={project} variant="panel" />;
}
