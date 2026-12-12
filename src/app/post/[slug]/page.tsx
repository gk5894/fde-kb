import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/content";
import { TAG_LABELS } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { PostActions } from "@/components/PostActions";

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/post/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  return { title: post?.title ?? "Post", description: post?.oneLiner };
}

export default async function PostPage({ params }: PageProps<"/post/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const isPodcast = post.type === "podcast";

  return (
    <article className="narrow">
      <p className="small">
        <Link href="/">← Back to feed</Link>
      </p>
      <div className="meta" style={{ marginBottom: "0.5rem" }}>
        <span className="badge">{isPodcast ? "Podcast" : "Article"}</span>
        <span>{post.sourceName}</span>
        {post.author && post.author !== post.sourceName && (
          <>
            <span className="dot" />
            <span>{post.author}</span>
          </>
        )}
        <span className="dot" />
        <time dateTime={post.published}>{formatDate(post.published)}</time>
        {post.readingMinutes ? (
          <>
            <span className="dot" />
            <span>
              {post.readingMinutes} min {isPodcast ? "listen" : "read"}
            </span>
          </>
        ) : null}
      </div>
      <h1>{post.title}</h1>

      <p style={{ margin: "1rem 0 1.5rem" }}>
        <a className="btn btn-primary" href={post.url} target="_blank" rel="noopener noreferrer">
          {isPodcast ? "Listen to the full episode" : "Read the original"} ↗
        </a>
      </p>

      <PostActions slug={post.slug} hasQuiz={post.quiz.length > 0} cardCount={post.flashcards.length} />

      <div className="prose">
        <h2>Summary</h2>
        <p>{post.summary}</p>

        <h2>{isPodcast ? `${post.takeaways.length} key takeaways` : "Key takeaways"}</h2>
        <ol className="takeaways">
          {post.takeaways.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ol>
      </div>

      {post.tags.length > 0 && (
        <div className="tags" aria-label="Topics">
          {post.tags.map((t) => (
            <span className="tag" key={t}>
              {TAG_LABELS[t] ?? t}
            </span>
          ))}
        </div>
      )}

      <p className="small muted" style={{ marginTop: "2rem" }}>
        This summary is written in our own words{post.generatedBy === "claude" ? " with help from Claude" : ""}. It can miss nuance, so read the original before you quote it.
      </p>
    </article>
  );
}
