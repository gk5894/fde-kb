"use client";
import Link from "next/link";
import { useState } from "react";
import { useUserData, type PostData, type QuizData } from "@/lib/userdata";
import { isDue, type CardState } from "@/lib/srs";
import { formatDate } from "@/lib/format";

interface Item {
  slug: string;
  title: string;
  sourceName: string;
  published: string;
  quizCount: number;
  cardIds: string[];
}

export function PracticeHome({ posts }: { posts: Item[] }) {
  const { get, ready } = useUserData();
  const [tab, setTab] = useState<"cards" | "quizzes">("cards");
  const [quizFilter, setQuizFilter] = useState<"all" | "taken" | "new">("all");

  const inDeck = posts.filter((p) => get<PostData>("post", p.slug)?.read || p.cardIds.some((id) => get("card", id)));
  const deckCards = inDeck.flatMap((p) => p.cardIds);
  const due = deckCards.filter((id) => isDue(get<CardState>("card", id))).length;
  const learned = deckCards.filter((id) => (get<CardState>("card", id)?.reps ?? 0) > 0).length;
  const quizzes = posts.filter((p) => p.quizCount > 0);
  const taken = quizzes.filter((p) => get<QuizData>("quiz", p.slug));
  const avg = taken.length
    ? Math.round((taken.reduce((s, p) => { const q = get<QuizData>("quiz", p.slug)!; return s + q.best / q.total; }, 0) / taken.length) * 100)
    : null;

  if (!ready) return null;

  return (
    <>
      <div className="stat-grid">
        <div className="card stat">
          <div className="num">{due}</div>
          <div className="label">Flashcards due today</div>
        </div>
        <div className="card stat">
          <div className="num">{learned}</div>
          <div className="label">Cards learned</div>
        </div>
        <div className="card stat">
          <div className="num">{taken.length}</div>
          <div className="label">Quizzes taken</div>
        </div>
        <div className="card stat">
          <div className="num">{avg === null ? "–" : `${avg}%`}</div>
          <div className="label">Average best score</div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "cards"} onClick={() => setTab("cards")}>
          Flashcards
        </button>
        <button role="tab" aria-selected={tab === "quizzes"} onClick={() => setTab("quizzes")}>
          Quizzes
        </button>
      </div>

      {tab === "cards" && (
        <div className="narrow">
          {inDeck.length === 0 ? (
            <div className="empty">
              <p>Your deck is empty.</p>
              <p className="small">Mark a post as read, or open one and choose “Study flashcards”, to add its cards here.</p>
            </div>
          ) : (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>{due > 0 ? `${due} cards to review` : "All caught up"}</h2>
              <p className="muted">
                Your deck has {deckCards.length} cards from {inDeck.length} {inDeck.length === 1 ? "post" : "posts"}.
                {due === 0 && " Come back tomorrow for the next review."}
              </p>
              <Link className="btn btn-primary" href="/practice/cards" aria-disabled={due === 0}>
                {due > 0 ? "Start review" : "Review anyway"}
              </Link>
            </div>
          )}
        </div>
      )}

      {tab === "quizzes" && (
        <>
          <div className="chips">
            {(["all", "new", "taken"] as const).map((f) => (
              <button key={f} className="chip" aria-pressed={quizFilter === f} onClick={() => setQuizFilter(f)}>
                {f === "all" ? "All" : f === "new" ? "Not taken" : "Taken"}
              </button>
            ))}
          </div>
          <ul className="list">
            {quizzes
              .filter((p) => {
                const t = !!get("quiz", p.slug);
                return quizFilter === "all" || (quizFilter === "taken" ? t : !t);
              })
              .map((p) => {
                const q = get<QuizData>("quiz", p.slug);
                return (
                  <li key={p.slug}>
                    <Link className="card post-card" href={`/practice/quiz/${p.slug}`}>
                      <div className="meta">
                        <span>{p.sourceName}</span>
                        <span className="dot" />
                        <span>{formatDate(p.published)}</span>
                        <span className="dot" />
                        <span>{p.quizCount} questions</span>
                        {q && (
                          <>
                            <span className="dot" />
                            <span className="badge badge-done">
                              Best {q.best}/{q.total}
                            </span>
                          </>
                        )}
                      </div>
                      <h3>{p.title}</h3>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </>
      )}
    </>
  );
}
