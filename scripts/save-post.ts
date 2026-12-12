/**
 * Turns a summary written by Claude Code into a feed post.
 *
 *   npm run feed:save -- <queue-item.json> <summary.json>
 *
 * Checks the summary against the same schema the API mode uses. On success it writes
 * content/feed/<slug>.json and deletes both input files. On failure it prints what's
 * wrong and changes nothing, so the summary can be fixed and saved again.
 */
import fs from "node:fs";
import path from "node:path";
import { PostSchema, buildPost, slugify, type ItemMeta } from "./feed-shared";

const [queueFile, summaryFile] = process.argv.slice(2);
if (!queueFile || !summaryFile) {
  console.error("Usage: npm run feed:save -- <queue-item.json> <summary.json>");
  process.exit(1);
}

const FEED_DIR = path.join(process.cwd(), "content", "feed");
const item = JSON.parse(fs.readFileSync(queueFile, "utf8")) as { meta: ItemMeta; instructions: string };

let raw: unknown;
try {
  raw = JSON.parse(fs.readFileSync(summaryFile, "utf8"));
} catch (e) {
  console.error(`Summary is not valid JSON: ${(e as Error).message}`);
  process.exit(1);
}

const parsed = PostSchema.safeParse(raw);
if (!parsed.success) {
  console.error("Summary doesn't match the schema:");
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  process.exit(1);
}
const out = parsed.data;

if (!out.relevant) {
  fs.rmSync(queueFile);
  fs.rmSync(summaryFile);
  console.log(`Skipped (not relevant): ${item.meta.title}`);
  process.exit(0);
}

const deep = item.instructions.includes("10–15");
const problems: string[] = [];
const [minT, maxT] = deep ? [10, 15] : [3, 6];
if (out.takeaways.length < minT || out.takeaways.length > maxT) problems.push(`takeaways: need ${minT}–${maxT}, got ${out.takeaways.length}`);
if (out.tags.length < 1 || out.tags.length > 3) problems.push(`tags: need 1–3, got ${out.tags.length}`);
out.quiz.forEach((q, i) => {
  if (q.options.length !== 4) problems.push(`quiz.${i}: need exactly 4 options`);
  if (q.answer < 0 || q.answer >= q.options.length) problems.push(`quiz.${i}: answer index out of range`);
});
if (out.quiz.length < 3) problems.push("quiz: need at least 3 questions");
if (out.flashcards.length < 4) problems.push("flashcards: need at least 4");
if (problems.length) {
  console.error("Summary needs fixes:");
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

fs.mkdirSync(FEED_DIR, { recursive: true });
let slug = slugify(out.title || item.meta.title);
if (fs.existsSync(path.join(FEED_DIR, `${slug}.json`))) slug = `${slug}-${item.meta.sourceId}`;
const post = buildPost(item.meta, out, slug);
fs.writeFileSync(path.join(FEED_DIR, `${slug}.json`), JSON.stringify(post, null, 2) + "\n");
fs.rmSync(queueFile);
fs.rmSync(summaryFile);
console.log(`Saved content/feed/${slug}.json`);
