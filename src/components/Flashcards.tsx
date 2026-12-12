"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useUserData, type PostData } from "@/lib/userdata";
import { describeInterval, isDue, newCard, review, type CardState, type Grade } from "@/lib/srs";

interface Card {
  id: string;
  postSlug: string;
  postTitle: string;
  front: string;
  back: string;
}

const SESSION_MAX = 20;

export function Flashcards({ cards }: { cards: Card[] }) {
  const { get, ready } = useUserData();
  const onlyPost = useSearchParams().get("post");

  // Pick this session's cards once user data has loaded.
  const initial = useMemo(() => {
    if (!ready) return null;
    if (onlyPost) return cards.filter((c) => c.postSlug === onlyPost);
    const inDeck = new Set(
      cards.filter((c) => get<PostData>("post", c.postSlug)?.read || get("card", c.id)).map((c) => c.postSlug),
    );
    const deck = cards.filter((c) => inDeck.has(c.postSlug));
    const due = deck.filter((c) => isDue(get<CardState>("card", c.id)));
    const list = due.length ? due : deck; // "Review anyway" when nothing is due
    return list
      .sort((a, b) => Date.parse(get<CardState>("card", a.id)?.due ?? "0") - Date.parse(get<CardState>("card", b.id)?.due ?? "0"))
      .slice(0, SESSION_MAX);
    // Built once per load: grading cards shouldn't reshuffle the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, onlyPost, cards]);

  if (!initial) return null;
  const title = onlyPost ? `Flashcards: ${cards.find((c) => c.postSlug === onlyPost)?.postTitle ?? ""}` : "Flashcard review";
  return <Session key={onlyPost ?? "all"} initial={initial} title={title} onlyPost={onlyPost} />;
}

function Session({ initial, title, onlyPost }: { initial: Card[]; title: string; onlyPost: string | null }) {
  const { get, set } = useUserData();
  const [queue, setQueue] = useState<Card[]>(initial);
  const [flipped, setFlipped] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  const card = queue[0];
  const state = card ? (get<CardState>("card", card.id) ?? newCard()) : null;

  const grade = useCallback(
    (g: Grade) => {
      if (!card || !state) return;
      set<CardState>("card", card.id, review(state, g));
      setFlipped(false);
      setDoneCount((n) => n + 1);
      // "Again" puts the card at the back of this session.
      setQueue((q) => (g === "again" ? [...q.slice(1), q[0]] : q.slice(1)));
    },
    [card, state, set],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!card) return;
      if ((e.key === " " || e.key === "Enter") && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && ["1", "2", "3"].includes(e.key)) {
        grade((["again", "good", "easy"] as Grade[])[Number(e.key) - 1]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, flipped, grade]);

  if (!card || !state) {
    return (
      <>
        <h1>{title}</h1>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{doneCount ? `Done — ${doneCount} cards reviewed` : "Nothing to review"}</h2>
          <p className="muted">
            {doneCount ? "Cards will come back when they're due." : "Mark posts as read to add their cards to your deck."}
          </p>
          <div className="row">
            <Link className="btn btn-primary" href="/practice">
              Back to practice
            </Link>
            {onlyPost && (
              <Link className="btn" href={`/post/${onlyPost}`}>
                Back to the post
              </Link>
            )}
          </div>
        </div>
      </>
    );
  }

  const preview = (g: Grade) => describeInterval(review(state, g).interval);

  return (
    <>
      <h1>{title}</h1>
      <div className="row small muted" style={{ marginBottom: "0.5rem" }}>
        <span>{queue.length} left</span>
        <span className="spacer" />
        <Link href={`/post/${card.postSlug}`} className="small">
          From: {card.postTitle}
        </Link>
      </div>
      <div className="card flashcard" aria-live="polite">
        <div className="front">{card.front}</div>
        {flipped && <div className="back">{card.back}</div>}
      </div>
      <div className="row" style={{ marginTop: "1rem", justifyContent: "center" }}>
        {!flipped ? (
          <button className="btn btn-primary" onClick={() => setFlipped(true)}>
            Show answer
          </button>
        ) : (
          <>
            <button className="btn" onClick={() => grade("again")}>
              Again <span className="small muted">· {preview("again")}</span>
            </button>
            <button className="btn btn-primary" onClick={() => grade("good")}>
              Got it <span className="small">· {preview("good")}</span>
            </button>
            <button className="btn" onClick={() => grade("easy")}>
              Easy <span className="small muted">· {preview("easy")}</span>
            </button>
          </>
        )}
      </div>
      <p className="small muted" style={{ textAlign: "center", marginTop: "1rem" }}>
        Keyboard: Space to flip, then 1 / 2 / 3.
      </p>
    </>
  );
}
