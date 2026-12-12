"use client";
import Link from "next/link";
import { useState } from "react";
import { useUserData, type QuizData } from "@/lib/userdata";
import type { QuizQuestion } from "@/lib/types";

export function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  const { get, set } = useUserData();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const prev = get<QuizData>("quiz", slug);

  const q = questions[index];

  function choose(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    const total = questions.length;
    set<QuizData>("quiz", slug, {
      best: Math.max(prev?.best ?? 0, score),
      last: score,
      total,
      attempts: (prev?.attempts ?? 0) + 1,
      lastAt: new Date().toISOString(),
    });
    setDone(true);
  }

  function restart() {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <h2 style={{ marginTop: 0 }}>
          You scored {score} of {questions.length}
        </h2>
        <p className="muted">
          {pct === 100 ? "Perfect — you've got the main ideas." : pct >= 60 ? "Good work. Reread the takeaways you missed." : "Worth another read of the takeaways, then try again."}
          {prev && ` Your best so far: ${Math.max(prev.best, score)} of ${questions.length}.`}
        </p>
        <div className="row">
          <button className="btn btn-primary" onClick={restart}>
            Try again
          </button>
          <Link className="btn" href={`/post/${slug}`}>
            Back to the post
          </Link>
          <Link className="btn btn-ghost" href="/practice">
            More practice
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: "1.5rem" }}>
      <div className="row small muted" style={{ marginBottom: "0.5rem" }}>
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span className="spacer" />
        <span>Score: {score}</span>
      </div>
      <div className="progress" aria-hidden>
        <span style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: "1.5rem 0 0" }}>
        <legend style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "1rem", lineHeight: 1.4 }}>{q.question}</legend>
        <div className="stack" style={{ gap: "0.6rem" }}>
          {q.options.map((opt, i) => {
            const state = picked === null ? "" : i === q.answer ? " is-correct" : i === picked ? " is-wrong" : "";
            return (
              <button key={i} className={`option${state}`} disabled={picked !== null} onClick={() => choose(i)}>
                <span className="sr-only">{state === " is-correct" ? "Correct answer: " : state === " is-wrong" ? "Your answer, incorrect: " : ""}</span>
                {opt}
              </button>
            );
          })}
        </div>
      </fieldset>
      {picked !== null && (
        <div className="feedback" role="status">
          <strong>{picked === q.answer ? "Correct." : "Not quite."}</strong> {q.explanation}
        </div>
      )}
      <div style={{ marginTop: "1.25rem" }}>
        <button className="btn btn-primary" disabled={picked === null} onClick={next}>
          {index + 1 < questions.length ? "Next question" : "See my score"}
        </button>
      </div>
    </div>
  );
}
