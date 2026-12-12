export type PostType = "article" | "podcast" | "talk";

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index into options of the correct answer. */
  answer: number;
  explanation: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface Post {
  slug: string;
  title: string;
  url: string;
  sourceId: string;
  sourceName: string;
  author?: string;
  /** ISO date the original was published. */
  published: string;
  type: PostType;
  /** One sentence shown on the feed card. */
  oneLiner: string;
  /** 2–4 sentence overview, written in our own words. */
  summary: string;
  /** 3–6 for articles, 10–15 for podcasts. */
  takeaways: string[];
  tags: string[];
  readingMinutes?: number;
  quiz: QuizQuestion[];
  flashcards: Flashcard[];
  /** ISO timestamp the item was added to the knowledge base. */
  addedAt: string;
  generatedBy: "claude" | "manual";
}

export interface Source {
  id: string;
  name: string;
  kind: "lab" | "engineer" | "company" | "podcast";
  /** "rss" reads an RSS/Atom feed; "html" scans a blog index page for links. */
  type: "rss" | "html";
  url: string;
  /** For html sources: a regex matched against each link's path. */
  linkPattern?: string;
  /** Default type for items without an audio file. */
  postType?: PostType;
  /** Write 10–15 takeaways for every item (used for Dwarkesh). */
  deepDive?: boolean;
  /** Optional: only keep feed items whose title or text matches this regex. */
  include?: string;
}

export interface Project {
  slug: string;
  order: number;
  title: string;
  summary: string;
  time: string;
  level: "Starter" | "Beginner" | "Intermediate";
  skills: string[];
  notebook?: string;
  /** Rendered HTML of the project body. */
  html: string;
}

export const TAGS = [
  "agents",
  "coding-tools",
  "evals",
  "rag",
  "tool-use",
  "prompting",
  "deployment",
  "infrastructure",
  "safety",
  "research",
  "product",
  "careers",
] as const;
export type Tag = (typeof TAGS)[number];

export const TAG_LABELS: Record<string, string> = {
  agents: "Agents",
  "coding-tools": "AI coding tools",
  evals: "Evals",
  rag: "RAG & retrieval",
  "tool-use": "Tool use & MCP",
  prompting: "Prompting & context",
  deployment: "Production & deployment",
  infrastructure: "Infrastructure",
  safety: "Safety & security",
  research: "Research",
  product: "Product & strategy",
  careers: "Careers & the field",
};
