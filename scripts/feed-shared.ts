/**
 * Shared by the feed scripts: the shape of a summary, the writing rules, and how a
 * summary becomes a post file. Used by ingest.ts (API mode) and save-post.ts
 * (when a scheduled Claude Code task writes the summary instead).
 */
import { z } from "zod";
import type { Post, PostType } from "../src/lib/types";
import { TAGS } from "../src/lib/types";

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/-$/, "");
}

export const PostSchema = z.object({
  title: z.string().describe("Clean title of the piece (fix casing, drop site name)."),
  one_liner: z.string().describe("One sentence, max 30 words, saying what the reader will learn."),
  summary: z.string().describe("2–4 sentences in plain language, in your own words."),
  takeaways: z.array(z.string()),
  tags: z.array(z.enum(TAGS)),
  reading_minutes: z.number().int(),
  quiz: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      answer: z.number().int().describe("0-based index of the correct option"),
      explanation: z.string(),
    }),
  ),
  flashcards: z.array(z.object({ front: z.string(), back: z.string() })),
  relevant: z
    .boolean()
    .describe("False if this is not about building, deploying or using AI (e.g. a hiring post or unrelated topic)."),
});


export const SYSTEM = `You write entries for a personal knowledge base. The reader is a former consultant/solutions engineer preparing for Forward Deployed Engineer (FDE) roles at AI companies. They are newer to coding, so explain jargon briefly in plain words.

The knowledge base tracks what engineers at AI labs and AI companies are building, and how they use AI tools day to day.

Rules:
- Write everything in your own words. Never copy sentences from the source. Short quoted phrases (under 10 words) only when essential.
- Be concrete: name the techniques, tools, numbers and decisions the piece describes. No filler like "the author discusses".
- Takeaways are standalone, specific points the reader could act on or repeat in an interview.
- Quiz: questions test understanding of the piece's main ideas, not trivia. Exactly 4 options each, one clearly correct. The explanation says why.
- Flashcards: front is a short question or term; back is a 1–3 sentence answer.
- Tags: 1–3 from the allowed list that best fit.`;

export type Summary = z.infer<typeof PostSchema>;

/** What to ask for, by kind of item. */
export function lengthInstructions(type: PostType, deep: boolean) {
  const what = type === "podcast" ? "a podcast episode transcript" : "an article";
  return deep || type === "podcast"
    ? `This is ${what}. Write 10–15 takeaways that distill the key ideas — who argued what, when it matters. 5 quiz questions, 6 flashcards.`
    : `This is ${what}. Write 3–6 takeaways. 3 quiz questions, 4 flashcards.`;
}

export interface ItemMeta {
  url: string;
  title: string;
  sourceId: string;
  sourceName: string;
  author?: string;
  published: string;
  type: PostType;
}

export function buildPost(meta: ItemMeta, out: Summary, slug: string): Post {
  return {
    slug,
    title: out.title || meta.title,
    url: meta.url,
    sourceId: meta.sourceId,
    sourceName: meta.sourceName,
    author: meta.author,
    published: new Date(meta.published).toISOString(),
    type: meta.type,
    oneLiner: out.one_liner,
    summary: out.summary,
    takeaways: out.takeaways,
    tags: Array.from(new Set(out.tags)),
    readingMinutes: out.reading_minutes,
    quiz: out.quiz.filter((q) => q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length),
    flashcards: out.flashcards,
    addedAt: new Date().toISOString(),
    generatedBy: "claude",
  };
}
