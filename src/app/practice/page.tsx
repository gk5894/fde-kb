import type { Metadata } from "next";
import { getPosts } from "@/lib/content";
import { PracticeHome } from "@/components/PracticeHome";

export const metadata: Metadata = { title: "Practice" };

export default function PracticePage() {
  const posts = getPosts().map((p) => ({
    slug: p.slug,
    title: p.title,
    sourceName: p.sourceName,
    published: p.published,
    quizCount: p.quiz.length,
    cardIds: p.flashcards.map((_, i) => `${p.slug}#${i}`),
  }));
  return (
    <>
      <h1>Practice</h1>
      <p className="lede">Flashcards bring back key ideas from posts you&apos;ve read, just before you&apos;d forget them. Quizzes check what you took away from any post.</p>
      <PracticeHome posts={posts} />
    </>
  );
}
