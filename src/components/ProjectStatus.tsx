"use client";
import { useUserData, type ProjectData } from "@/lib/userdata";

export function ProjectStatus({ slug }: { slug: string }) {
  const { get, set } = useUserData();
  const status = get<ProjectData>("project", slug)?.status ?? "not-started";
  return (
    <div className="row">
      <label htmlFor="status" className="sr-only">
        Project status
      </label>
      <select
        id="status"
        className="select"
        style={{ width: "auto" }}
        value={status}
        onChange={(e) => set<ProjectData>("project", slug, { status: e.target.value as ProjectData["status"] })}
      >
        <option value="not-started">Not started</option>
        <option value="in-progress">In progress</option>
        <option value="done">Done ✓</option>
      </select>
    </div>
  );
}
