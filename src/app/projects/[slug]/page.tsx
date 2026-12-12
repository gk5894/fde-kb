import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, getProjects } from "@/lib/content";
import { ProjectStatus } from "@/components/ProjectStatus";

const REPO = process.env.NEXT_PUBLIC_GITHUB_REPO; // e.g. "your-name/ai-field-notes"

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: getProject(slug)?.title ?? "Project" };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const all = getProjects();
  const next = all.find((p) => p.order === project.order + 1);

  const colabUrl =
    project.notebook && REPO ? `https://colab.research.google.com/github/${REPO}/blob/main/public/${project.notebook}` : null;

  return (
    <article className="narrow">
      <p className="small">
        <Link href="/projects">← All projects</Link>
      </p>
      <div className="meta">
        <span className="badge">Project {project.order}</span>
        <span>{project.level}</span>
        <span className="dot" />
        <span>{project.time}</span>
      </div>
      <h1>{project.title}</h1>
      <p className="lede" style={{ marginBottom: "1.25rem" }}>
        {project.summary}
      </p>

      <div className="row" style={{ marginBottom: "1.5rem" }}>
        {project.notebook &&
          (colabUrl ? (
            <a className="btn btn-primary" href={colabUrl} target="_blank" rel="noopener noreferrer">
              Open the notebook in Colab ↗
            </a>
          ) : (
            <a className="btn btn-primary" href={`/${project.notebook}`} download>
              Download the notebook
            </a>
          ))}
        <ProjectStatus slug={project.slug} />
      </div>
      {project.notebook && !colabUrl && (
        <p className="small muted">
          To open it in Colab: go to colab.research.google.com → File → Upload notebook, and pick the file you
          downloaded.
        </p>
      )}

      <div className="prose" dangerouslySetInnerHTML={{ __html: project.html }} />

      {next && (
        <div className="card" style={{ marginTop: "2.5rem" }}>
          <p className="small muted" style={{ margin: 0 }}>
            Next project
          </p>
          <Link href={`/projects/${next.slug}`} style={{ fontWeight: 600 }}>
            {next.order}. {next.title} →
          </Link>
        </div>
      )}
    </article>
  );
}
