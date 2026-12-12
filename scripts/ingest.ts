/**
 * Daily feed ingestion.
 *
 * 1. Reads content/sources.json.
 * 2. Finds posts and episodes that aren't in content/feed/ yet.
 * 3. Pulls the text of each one (RSS content, or the page itself).
 * 4. Asks Claude for a summary, takeaways, tags, a quiz and flashcards.
 * 5. Writes one JSON file per post to content/feed/.
 *
 * Usage:
 *   npm run ingest                 # normal daily run
 *   npm run ingest -- --dry-run    # list what would be added; no Claude calls
 *   npm run ingest -- --source dwarkesh --max 2
 *
 * Env:
 *   ANTHROPIC_API_KEY   (or an `ant auth login` profile)
 *   INGEST_MAX_NEW      max posts added per run (default 8) — the spending cap
 *   INGEST_MAX_AGE_DAYS ignore posts older than this (default 30)
 *   INGEST_MODEL        model for regular articles (default claude-haiku-5-5, the cheapest)
 *   INGEST_DEEP_MODEL   model for podcasts and deep dives (default claude-sonnet-5-5)
 */
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import Parser from "rss-parser";
import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";
import type { Post, PostType, Source } from "../src/lib/types";
import { EnvHttpProxyAgent, setGlobalDispatcher } from "undici";

// Cloud sandboxes reach the internet through a proxy set in HTTPS_PROXY/HTTP_PROXY.
// Node's built-in fetch ignores those variables, so route requests through them.
if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy) {
  setGlobalDispatcher(new EnvHttpProxyAgent());
}
import { PostSchema, SYSTEM, buildPost, lengthInstructions, slugify } from "./feed-shared";

const ROOT = process.cwd();
const FEED_DIR = path.join(ROOT, "content", "feed");
const SOURCES = JSON.parse(
  fs.readFileSync(path.join(ROOT, "content", "sources.json"), "utf8"),
) as Source[];

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const DRY_RUN = flag("dry-run");
/** Debug aid: save each item's extracted text to this folder instead of summarizing. */
const DUMP_DIR = opt("dump");
/** No-API mode: save each new item (metadata + text) to this folder for a Claude Code task to summarize. */
const QUEUE_DIR = opt("queue");
const ONLY_SOURCE = opt("source");
const MAX_NEW = Number(opt("max") ?? process.env.INGEST_MAX_NEW ?? 8);
const MAX_AGE_DAYS = Number(opt("max-age-days") ?? process.env.INGEST_MAX_AGE_DAYS ?? 30);
const PER_SOURCE = Number(opt("per-source") ?? 3);
// Cost: most posts are short articles, so they go to the cheapest model. Only long
// podcasts and deep dives (10–15 takeaways) use a stronger one.
const MODEL = process.env.INGEST_MODEL ?? "claude-haiku-5-5";
const DEEP_MODEL = process.env.INGEST_DEEP_MODEL ?? "claude-sonnet-5-5";
// Cap how much text we send. Past this, extra text adds cost but rarely changes the summary.
const MAX_CHARS = 40_000; // ~10k tokens, enough for a long article
const MAX_CHARS_DEEP = 160_000; // ~40k tokens, about 2.5 hours of podcast transcript
const UA = "Mozilla/5.0 (compatible; ai-knowledge-base/1.0; personal reading list)";

interface Candidate {
  source: Source;
  url: string;
  title: string;
  published?: string;
  author?: string;
  rssText?: string;
  /** True when the feed item carries an audio file (a podcast episode). */
  hasAudio?: boolean;
}

// ---------- helpers ----------

function normalizeUrl(u: string) {
  try {
    const url = new URL(u);
    url.hash = "";
    url.search = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
}

/** "fetch failed" hides the real reason (DNS, refused, proxy 403…) in error.cause. */
function describeError(e: unknown): string {
  const err = e as Error & { cause?: { code?: string; message?: string } };
  const cause = err.cause ? ` (${err.cause.code ?? ""}${err.cause.code && err.cause.message ? ": " : ""}${err.cause.message ?? ""})` : "";
  return `${err.message}${cause}`;
}

async function fetchText(url: string): Promise<string> {
  return (await fetchPage(url)).html;
}

async function fetchPage(url: string): Promise<{ html: string; finalUrl: string }> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml" },
    redirect: "follow",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return { html: await res.text(), finalUrl: res.url || url };
}

function htmlToText(html: string): string {
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
  return (document.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

function readArticle(html: string): { text: string; title?: string; published?: string; author?: string } {
  const { document } = parseHTML(html);
  const meta = (sel: string) => document.querySelector(sel)?.getAttribute("content") ?? undefined;
  const published =
    meta('meta[property="article:published_time"]') ??
    document.querySelector("time[datetime]")?.getAttribute("datetime") ??
    undefined;
  const ogTitle = meta('meta[property="og:title"]');
  const author = meta('meta[name="author"]');
  // Readability mutates the document, so read metadata first.
  const article = new Readability(document as unknown as Document).parse();
  const text = (article?.textContent ?? document.body?.textContent ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, title: ogTitle ?? article?.title ?? undefined, published, author: author ?? article?.byline ?? undefined };
}

function loadExisting(): { urls: Set<string>; slugs: Set<string> } {
  const urls = new Set<string>();
  const slugs = new Set<string>();
  if (!fs.existsSync(FEED_DIR)) return { urls, slugs };
  for (const f of fs.readdirSync(FEED_DIR)) {
    if (!f.endsWith(".json")) continue;
    const p = JSON.parse(fs.readFileSync(path.join(FEED_DIR, f), "utf8")) as Post;
    urls.add(normalizeUrl(p.url));
    slugs.add(p.slug);
  }
  return { urls, slugs };
}

// ---------- discovery ----------

const rss = new Parser({ headers: { "user-agent": UA }, timeout: 30_000 });

async function discoverRss(source: Source): Promise<Candidate[]> {
  // Fetch ourselves so a stray BOM or whitespace before <?xml doesn't break parsing.
  const xml = (await fetchText(source.url)).replace(/^\uFEFF/, "").trimStart();
  const feed = await rss.parseString(xml);
  const include = source.include ? new RegExp(source.include, "i") : null;
  return (feed.items ?? [])
    .filter((it) => it.link && it.title)
    .filter((it) => !include || include.test(`${it.title} ${it.contentSnippet ?? ""}`))
    .map((it) => {
      const encoded = (it as Record<string, unknown>)["content:encoded"] as string | undefined;
      const body = encoded ?? it.content ?? "";
      return {
        source,
        url: it.link!,
        title: it.title!.trim(),
        published: it.isoDate ?? it.pubDate,
        author: it.creator ?? (it as Record<string, unknown>).author as string | undefined,
        rssText: body ? htmlToText(body) : undefined,
        hasAudio: !!it.enclosure?.type?.startsWith("audio"),
      };
    });
}

async function discoverHtml(source: Source): Promise<Candidate[]> {
  // Resolve links against the final URL: some blogs redirect to another host.
  const { html, finalUrl } = await fetchPage(source.url);
  const { document } = parseHTML(html);
  const pattern = new RegExp(source.linkPattern ?? ".");
  const base = new URL(finalUrl);
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const a of Array.from(document.querySelectorAll("a[href]"))) {
    const href = a.getAttribute("href")!;
    let url: URL;
    try {
      url = new URL(href, base);
    } catch {
      continue;
    }
    if (url.host !== base.host || !pattern.test(url.pathname)) continue;
    const key = normalizeUrl(url.toString());
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ source, url: key, title: (a.textContent ?? "").trim() });
  }
  return out;
}

// ---------- summarizing ----------

async function summarize(client: Anthropic, c: Candidate, text: string, type: PostType) {
  const deep = type === "podcast" || !!c.source.deepDive;
  const instructions = lengthInstructions(type, deep);

  const model = deep ? DEEP_MODEL : MODEL;
  const limit = deep ? MAX_CHARS_DEEP : MAX_CHARS;
  if (text.length > limit) text = text.slice(0, limit) + "\n[…truncated]";
  // Server-side fallback is only offered on Opus models.
  const fallback = model.startsWith("claude-opus")
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};

  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    ...fallback,
    // Summarizing needs little reasoning: low effort keeps thinking (billed as output) short.
    output_config: { effort: deep ? "medium" : "low", format: betaZodOutputFormat(PostSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `${instructions}\n\nSource: ${c.source.name}\nTitle: ${c.title}\nURL: ${c.url}\n\n<content>\n${text}\n</content>`,
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error(`Refused: ${response.stop_details?.category ?? "unknown"}`);
  if (response.stop_reason === "max_tokens") throw new Error("Hit max_tokens");
  const out = response.parsed_output;
  if (!out) throw new Error("Could not parse model output");
  const u = response.usage;
  console.log(`    ${model} tokens in=${u.input_tokens} out=${u.output_tokens}`);
  return out;
}

// ---------- main ----------

async function main() {
  fs.mkdirSync(FEED_DIR, { recursive: true });
  const existing = loadExisting();
  const cutoff = Date.now() - MAX_AGE_DAYS * 86_400_000;

  const sources = SOURCES.filter((s) => !ONLY_SOURCE || s.id === ONLY_SOURCE);
  const queue: Candidate[] = [];

  for (const source of sources) {
    try {
      const found = source.type === "rss" ? await discoverRss(source) : await discoverHtml(source);
      const fresh = found.filter((c) => !existing.urls.has(normalizeUrl(c.url)));
      let kept = 0;
      let opened = 0;
      for (const c of fresh) {
        if (kept >= PER_SOURCE) break;
        // Blog index pages list newest first; opening more than ~10 only finds old posts.
        if (source.type === "html" && opened++ >= 10) break;
        // HTML sources have no date until we open the page.
        if (!c.published && source.type === "html") {
          try {
            const page = readArticle(await fetchText(c.url));
            c.published = page.published;
            c.title = page.title ?? c.title;
            c.author = page.author;
            c.rssText = page.text;
          } catch (e) {
            console.warn(`  ! ${c.url}: ${describeError(e)}`);
            continue;
          }
        }
        if (!c.published || Date.parse(c.published) < cutoff) continue;
        queue.push(c);
        kept++;
      }
      console.log(`${source.name}: ${found.length} found, ${kept} new`);
    } catch (e) {
      console.warn(`${source.name}: failed — ${describeError(e)}`);
    }
  }

  queue.sort((a, b) => Date.parse(b.published!) - Date.parse(a.published!));
  const batch = queue.slice(0, MAX_NEW);
  if (queue.length > batch.length) {
    console.log(`Cap reached: adding ${batch.length} of ${queue.length} new items (INGEST_MAX_NEW=${MAX_NEW}).`);
  }

  if (QUEUE_DIR) {
    fs.mkdirSync(QUEUE_DIR, { recursive: true });
    const queued = new Set(fs.readdirSync(QUEUE_DIR));
    // Remove summaries left behind for items that are no longer queued.
    const outDir = path.join(QUEUE_DIR, "out");
    if (fs.existsSync(outDir)) {
      for (const f of fs.readdirSync(outDir)) if (!queued.has(f)) fs.rmSync(path.join(outDir, f));
    }
    let n = 0;
    for (const c of batch) {
      const type: PostType = c.hasAudio ? "podcast" : (c.source.postType ?? "article");
      const deep = type === "podcast" || !!c.source.deepDive;
      const file = `${slugify(c.title)}.json`;
      if (queued.has(file)) continue;
      try {
        let text = c.rssText ?? "";
        if (text.length < 1500) text = readArticle(await fetchText(c.url)).text;
        if (text.length < 300) throw new Error("Not enough text to summarize");
        const limit = deep ? MAX_CHARS_DEEP : MAX_CHARS;
        if (text.length > limit) text = text.slice(0, limit) + "\n[…truncated]";
        const item = {
          meta: { url: c.url, title: c.title, sourceId: c.source.id, sourceName: c.source.name, author: c.author, published: c.published, type },
          instructions: lengthInstructions(type, deep),
          text,
        };
        fs.writeFileSync(path.join(QUEUE_DIR, file), JSON.stringify(item, null, 2) + "\n");
        console.log(`  queued: ${file} (${text.length} chars)`);
        n++;
      } catch (e) {
        console.warn(`  ! ${c.url}: ${describeError(e)}`);
      }
    }
    console.log(`Queued ${n} item(s) in ${QUEUE_DIR}.`);
    return;
  }

  if (DRY_RUN || DUMP_DIR) {
    for (const c of batch) {
      console.log(`  would add: [${c.source.id}] ${c.title} (${c.published?.slice(0, 10)}) ${c.url}`);
      if (DUMP_DIR) {
        let text = c.rssText ?? "";
        if (text.length < 1500) text = readArticle(await fetchText(c.url)).text;
        fs.mkdirSync(DUMP_DIR, { recursive: true });
        const file = path.join(DUMP_DIR, `${c.source.id}--${slugify(c.title)}.txt`);
        fs.writeFileSync(file, `TITLE: ${c.title}\nURL: ${c.url}\nDATE: ${c.published}\nAUTHOR: ${c.author ?? ""}\n\n${text}`);
        console.log(`    ${text.length} chars → ${file}`);
      }
    }
    return;
  }

  const client = new Anthropic();
  let added = 0;
  for (const c of batch) {
    const type: PostType = c.hasAudio ? "podcast" : (c.source.postType ?? "article");
    console.log(`→ ${c.source.name}: ${c.title}`);
    try {
      let text = c.rssText ?? "";
      if (text.length < 1500) text = readArticle(await fetchText(c.url)).text;
      if (text.length < 300) throw new Error("Not enough text to summarize");

      const out = await summarize(client, c, text, type);
      if (!out.relevant) {
        console.log("    skipped: not relevant");
        continue;
      }
      let slug = slugify(out.title || c.title);
      if (existing.slugs.has(slug)) slug = `${slug}-${c.source.id}`;
      const post = buildPost(
        { url: c.url, title: c.title, sourceId: c.source.id, sourceName: c.source.name, author: c.author, published: c.published!, type },
        out,
        slug,
      );
      fs.writeFileSync(path.join(FEED_DIR, `${slug}.json`), JSON.stringify(post, null, 2) + "\n");
      existing.slugs.add(slug);
      existing.urls.add(normalizeUrl(c.url));
      added++;
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) {
        console.error("No valid Claude credentials. Set ANTHROPIC_API_KEY (or run `ant auth login`).");
        process.exit(1);
      } else if (e instanceof Anthropic.RateLimitError) {
        console.warn("    rate limited — stopping this run; the rest will be picked up next time");
        break;
      } else if (e instanceof Anthropic.APIError) {
        console.warn(`    API error ${e.status}: ${e.message}`);
      } else {
        console.warn(`    failed: ${(e as Error).message}`);
      }
    }
  }
  console.log(`Done. Added ${added} item(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
