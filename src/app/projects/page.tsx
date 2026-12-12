import type { Metadata } from "next";
import { getProjects } from "@/lib/content";
import { ProjectList } from "@/components/ProjectList";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const projects = getProjects().map(({ html, ...p }) => p);
  return (
    <>
      <h1>Mini-projects</h1>
      <p className="lede">
        Small builds you can do in any order, at your own pace. Each one runs in Google Colab, a free notebook in your
        browser, so there&apos;s nothing to install. The first ones assume no Python at all.
      </p>
      <ProjectList projects={projects} />
    </>
  );
}
