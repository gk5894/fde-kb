"use client";
import Link from "next/link";
import { useUserData, type ProjectData } from "@/lib/userdata";
import type { Project } from "@/lib/types";

const STATUS_LABEL = { "not-started": "Not started", "in-progress": "In progress", done: "Done" } as const;

export function ProjectList({ projects }: { projects: Omit<Project, "html">[] }) {
  const { get } = useUserData();
  const done = projects.filter((p) => get<ProjectData>("project", p.slug)?.status === "done").length;
  return (
    <>
      <div className="row small muted" style={{ marginBottom: "0.5rem" }}>
        <span>
          {done} of {projects.length} done
        </span>
      </div>
      <div className="progress" aria-hidden style={{ marginBottom: "1.5rem" }}>
        <span style={{ width: `${(done / Math.max(projects.length, 1)) * 100}%` }} />
      </div>
      <ul className="list">
        {projects.map((p) => {
          const status = get<ProjectData>("project", p.slug)?.status ?? "not-started";
          return (
            <li key={p.slug}>
              <Link href={`/projects/${p.slug}`} className="card post-card">
                <div className="meta">
                  <span className={`badge${status === "done" ? " badge-done" : ""}`}>
                    {status === "done" ? "✓ " : ""}
                    {STATUS_LABEL[status]}
                  </span>
                  <span>{p.level}</span>
                  <span className="dot" />
                  <span>{p.time}</span>
                </div>
                <h3>
                  {p.order}. {p.title}
                </h3>
                <p>{p.summary}</p>
                {p.skills.length > 0 && (
                  <div className="tags">
                    {p.skills.map((s) => (
                      <span key={s} className="tag">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
