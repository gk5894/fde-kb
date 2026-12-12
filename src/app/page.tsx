import { getPosts, getSources } from "@/lib/content";
import { FeedList } from "@/components/FeedList";

export default function FeedPage() {
  const posts = getPosts();
  const sources = getSources();
  const lite = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    sourceId: p.sourceId,
    sourceName: p.sourceName,
    published: p.published,
    type: p.type,
    oneLiner: p.oneLiner,
    tags: p.tags,
    readingMinutes: p.readingMinutes,
    takeawayCount: p.takeaways.length,
    searchText: `${p.title} ${p.oneLiner} ${p.summary} ${p.takeaways.join(" ")} ${p.sourceName}`.toLowerCase(),
  }));
  return (
    <>
      <h1>Feed</h1>
      <p className="lede">
        What engineers at Anthropic, OpenAI and other AI companies are building, and how they use AI tools.
        Updated daily from {sources.length} sources.
      </p>
      <FeedList posts={lite} sources={sources.map((s) => ({ id: s.id, name: s.name }))} />
    </>
  );
}
