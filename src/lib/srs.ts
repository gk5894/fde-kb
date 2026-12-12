/**
 * Spaced repetition, simplified SM-2.
 * Each card has an interval (days) and ease. Answers:
 *   again → see it again today, ease drops
 *   good  → interval grows by ease
 *   easy  → interval grows faster, ease rises
 */
export interface CardState {
  due: string; // ISO date
  interval: number; // days
  ease: number;
  reps: number;
  lapses: number;
}

export type Grade = "again" | "good" | "easy";

const DAY = 86_400_000;

export function newCard(now = new Date()): CardState {
  return { due: now.toISOString(), interval: 0, ease: 2.5, reps: 0, lapses: 0 };
}

export function review(state: CardState, grade: Grade, now = new Date()): CardState {
  let { interval, ease, reps, lapses } = state;
  if (grade === "again") {
    lapses += 1;
    reps = 0;
    ease = Math.max(1.3, ease - 0.2);
    interval = 0;
    return { due: new Date(now.getTime() + 10 * 60_000).toISOString(), interval, ease, reps, lapses };
  }
  reps += 1;
  if (grade === "easy") ease = Math.min(3.0, ease + 0.15);
  if (reps === 1) interval = grade === "easy" ? 4 : 1;
  else if (reps === 2) interval = grade === "easy" ? 8 : 3;
  else interval = Math.round(interval * ease * (grade === "easy" ? 1.3 : 1));
  return { due: new Date(now.getTime() + interval * DAY).toISOString(), interval, ease, reps, lapses };
}

export function isDue(state: CardState | undefined, now = new Date()) {
  return !state || Date.parse(state.due) <= now.getTime();
}

export function describeInterval(days: number) {
  if (days <= 0) return "in 10 min";
  if (days === 1) return "tomorrow";
  if (days < 30) return `in ${days} days`;
  return `in ${Math.round(days / 30)} mo`;
}
