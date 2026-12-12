"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useUserData, type PostData, type QuizData } from "@/lib/userdata";

export function PostActions({ slug, hasQuiz, cardCount }: { slug: string; hasQuiz: boolean; cardCount: number }) {
  const { get, update, ready } = useUserData();
  const data = get<PostData>("post", slug) ?? {};
  const quiz = get<QuizData>("quiz", slug);
  const [notes, setNotes] = useState("");
  const [savedNote, setSavedNote] = useState<"idle" | "saving" | "saved">("idle");
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (ready && !loaded.current) {
      setNotes(data.notes ?? "");
      loaded.current = true;
    }
  }, [ready, data.notes]);

  function onNotes(value: string) {
    setNotes(value);
    setSavedNote("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      update<PostData>("post", slug, { notes: value });
      setSavedNote("saved");
    }, 600);
  }

  return (
    <>
      <div className="row" style={{ marginBottom: "1.5rem" }}>
        <button className="btn btn-sm" aria-pressed={!!data.saved} onClick={() => update<PostData>("post", slug, { saved: !data.saved })}>
          {data.saved ? "★ Saved" : "☆ Save"}
        </button>
        <button className="btn btn-sm" aria-pressed={!!data.read} onClick={() => update<PostData>("post", slug, { read: !data.read })}>
          {data.read ? "✓ Read" : "Mark as read"}
        </button>
        {hasQuiz && (
          <Link className="btn btn-sm" href={`/practice/quiz/${slug}`}>
            {quiz ? `Retake quiz (best ${quiz.best}/${quiz.total})` : "Take the quiz"}
          </Link>
        )}
        {cardCount > 0 && (
          <Link className="btn btn-sm" href={`/practice/cards?post=${slug}`}>
            Study {cardCount} flashcards
          </Link>
        )}
      </div>
      <details className="card" style={{ marginBottom: "1rem" }} open={!!data.notes}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>My notes</summary>
        <div style={{ marginTop: "0.75rem" }}>
          <label htmlFor="notes" className="sr-only">
            My notes
          </label>
          <textarea
            id="notes"
            className="textarea"
            placeholder="What stood out? How would you use this with a customer?"
            value={notes}
            onChange={(e) => onNotes(e.target.value)}
          />
          <p className="small muted" aria-live="polite" style={{ margin: "0.4rem 0 0" }}>
            {savedNote === "saving" ? "Saving…" : savedNote === "saved" ? "Saved" : "Notes save automatically."}
          </p>
        </div>
      </details>
    </>
  );
}
