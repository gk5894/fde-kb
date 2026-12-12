import type { Metadata } from "next";
import { Suspense } from "react";
import { getPosts } from "@/lib/content";
import { Flashcards } from "@/components/Flashcards";

export const metadata: Metadata = { title: "Flashcards" };

export default function CardsPage() {
  const cards = getPosts().flatMap((p) =>
    p.flashcards.map((c, i) => ({ id: `${p.slug}#${i}`, postSlug: p.slug, postTitle: p.title, ...c })),
  );
  return (
    <div className="narrow">
      <Suspense>
        <Flashcards cards={cards} />
      </Suspense>
    </div>
  );
}
