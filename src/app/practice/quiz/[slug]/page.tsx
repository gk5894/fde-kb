import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/content";
import { Quiz } from "@/components/Quiz";

export function generateStaticParams() {
  return getPosts().filter((p) => p.quiz.length).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/practice/quiz/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Quiz: ${getPost(slug)?.title ?? ""}` };
}

export default async function QuizPage({ params }: PageProps<"/practice/quiz/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post || !post.quiz.length) notFound();
  return (
    <div className="narrow">
      <p className="small">
        <Link href={`/post/${post.slug}`}>← Back to the post</Link>
      </p>
      <p className="badge">Quiz</p>
      <h1>{post.title}</h1>
      <Quiz slug={post.slug} questions={post.quiz} />
    </div>
  );
}
