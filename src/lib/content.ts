import "server-only";
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import type { Post, Project, Source } from "./types";

const ROOT = process.cwd();
const FEED_DIR = path.join(ROOT, "content", "feed");
const PROJECTS_DIR = path.join(ROOT, "content", "projects");

export function getSources(): Source[] {
  return JSON.parse(fs.readFileSync(path.join(ROOT, "content", "sources.json"), "utf8"));
}

export function getPosts(): Post[] {
  if (!fs.existsSync(FEED_DIR)) return [];
  return fs
    .readdirSync(FEED_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(FEED_DIR, f), "utf8")) as Post)
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}

/** Minimal frontmatter: `key: value` lines between --- fences; arrays as [a, b]. */
function parseFrontmatter(raw: string): { data: Record<string, string | string[]>; body: string } {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string | string[]> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim();
    data[key] = value.startsWith("[")
      ? value.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean)
      : value.replace(/^["']|["']$/g, "");
  }
  return { data, body: m[2] };
}

export function getProjects(): Project[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, body } = parseFrontmatter(fs.readFileSync(path.join(PROJECTS_DIR, f), "utf8"));
      return {
        slug: f.replace(/\.md$/, "").replace(/^\d+-/, ""),
        order: Number(data.order ?? 99),
        title: String(data.title ?? f),
        summary: String(data.summary ?? ""),
        time: String(data.time ?? ""),
        level: (data.level as Project["level"]) ?? "Beginner",
        skills: Array.isArray(data.skills) ? data.skills : [],
        notebook: data.notebook ? String(data.notebook) : undefined,
        html: marked.parse(body, { async: false }) as string,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}
