"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useUserData, type PostData } from "@/lib/userdata";
import { TAG_LABELS, type PostType } from "@/lib/types";
import { formatDate } from "@/lib/format";

export interface FeedItem {
  slug: string;
  title: string;
  sourceId: string;
  sourceName: string;
  published: string;
  type: PostType;
  oneLiner: string;
  tags: string[];
  readingMinutes?: number;
  takeawayCount: number;
  searchText: string;
}

const PAGE = 20;
const TYPE_LABEL: Record<PostType, string> = { article: "Article", podcast: "Podcast", talk: "Talk" };

export function FeedList({ posts, sources }: { posts: FeedItem[]; sources: { id: string; name: string }[] }) {
  const { get } = useUserData();
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | PostType>("all");
  const [source, setSource] = useState("all");
  const [tag, setTag] = useState<string | null>(null);
  const [show, setShow] = useState<"all" | "saved" | "unread">("all");
  const [limit, setLimit] = useState(PAGE);

  const usedTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return Object.keys(TAG_LABELS).filter((t) => counts.has(t));
  }, [posts]);

  const filtered = posts.filter((p) => {
    const d = get<PostData>("post", p.slug);
    if (show === "saved" && !d?.saved) return false;
    if (show === "unread" && d?.read) return false;
    if (type !== "all" && p.type !== type) return false;
    if (source !== "all" && p.sourceId !== source) return false;
    if (tag && !p.tags.includes(tag)) return false;
    if (q && !q.toLowerCase().split(/\s+/).every((w) => p.searchText.includes(w))) return false;
    return true;
  });

  const reset = () => setLimit(PAGE);

  return (
    <>
      <div className="toolbar" role="search">
        <label htmlFor="q" className="sr-only">
          Search
        </label>
        <input
          id="q"
          className="input"
          type="search"
          placeholder="Search posts and takeaways"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            reset();
          }}
        />
        <label htmlFor="type" className="sr-only">
          Type
        </label>
        <select id="type" className="select" value={type} onChange={(e) => { setType(e.target.value as typeof type); reset(); }}>
          <option value="all">All types</option>
          <option value="article">Articles</option>
          <option value="podcast">Podcasts</option>
        </select>
        <label htmlFor="source" className="sr-only">
          Source
        </label>
        <select id="source" className="select" value={source} onChange={(e) => { setSource(e.target.value); reset(); }}>
          <option value="all">All sources</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <label htmlFor="show" className="sr-only">
          Show
        </label>
        <select id="show" className="select" value={show} onChange={(e) => { setShow(e.target.value as typeof show); reset(); }}>
          <option value="all">Everything</option>
          <option value="unread">Unread</option>
          <option value="saved">Saved</option>
        </select>
      </div>

      <div className="chips" aria-label="Filter by topic">
        <button className="chip" aria-pressed={tag === null} onClick={() => { setTag(null); reset(); }}>
          All topics
        </button>
        {usedTags.map((t) => (
          <button key={t} className="chip" aria-pressed={tag === t} onClick={() => { setTag(tag === t ? null : t); reset(); }}>
            {TAG_LABELS[t]}
          </button>
        ))}
      </div>

      <p className="small muted" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "post" : "posts"}
      </p>

      {filtered.length === 0 ? (
        <div className="empty">
          {show === "saved" ? "Nothing saved yet. Open a post and press Save." : "No posts match these filters."}
        </div>
      ) : (
        <ul className="list">
          {filtered.slice(0, limit).map((p) => {
            const d = get<PostData>("post", p.slug);
            return (
              <li key={p.slug}>
                <Link href={`/post/${p.slug}`} className={`card post-card${d?.read ? " is-read" : ""}`}>
                  <div className="meta">
                    <span className="badge">{TYPE_LABEL[p.type]}</span>
                    <span>{p.sourceName}</span>
                    <span className="dot" />
                    <time dateTime={p.published}>{formatDate(p.published)}</time>
                    {p.readingMinutes ? (
                      <>
                        <span className="dot" />
                        <span>{p.readingMinutes} min</span>
                      </>
                    ) : null}
                    {d?.saved && (
                      <>
                        <span className="dot" />
                        <span>Saved</span>
                      </>
                    )}
                    {d?.read && (
                      <>
                        <span className="dot" />
                        <span>Read</span>
                      </>
                    )}
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.oneLiner}</p>
                  {p.type === "podcast" && <p className="small" style={{ marginTop: 6 }}>{p.takeawayCount} key takeaways</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {filtered.length > limit && (
        <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
          <button className="btn" onClick={() => setLimit(limit + PAGE)}>
            Show more
          </button>
        </div>
      )}
    </>
  );
}
