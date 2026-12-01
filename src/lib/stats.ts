import type { ExamId, Question, SyllabusTopic } from "./content/types";

export type QRef = Pick<Question, "id" | "topic" | "answer">;
import type { Attempt } from "./scoring";

export interface Progress {
  v: 1;
  done: Record<string, boolean>;
  saved: Record<string, boolean>;
  practice: Record<string, boolean>;
  days: string[];
  history: Attempt[];
  /** Spaced-review schedule for notes topics studied in guided mode, keyed like "gs|polity|p4". */
  review: Record<string, Review>;
  updatedAt: number;
}

/** Leitner-style box: higher boxes come back less often. due is a local date (YYYY-MM-DD). */
export interface Review { b: number; due: string; at: number }
export type Rating = 0 | 1 | 2 | 3; // again, hard, good, easy
/** Days until the next review for each box. */
export const REVIEW_DAYS = [1, 3, 7, 16, 35, 75];

/** Next review after a self-rating: "again" restarts, "hard" repeats the box, "good" moves up one, "easy" two. */
export function scheduleReview(prev: Review | undefined, rating: Rating, now = new Date()): Review {
  const b0 = prev?.b ?? -1;
  const b = rating === 0 ? 0 : rating === 1 ? Math.max(0, b0) : Math.min(REVIEW_DAYS.length - 1, b0 + rating - 1);
  const d = new Date(now);
  d.setDate(d.getDate() + REVIEW_DAYS[b]);
  return { b, due: dayKey(d), at: now.getTime() };
}

/** Review keys due on or before today, most overdue first. */
export function dueReviews(review: Record<string, Review>, today = new Date()): string[] {
  const t = dayKey(today);
  return Object.entries(review).filter(([, r]) => r.due <= t).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([k]) => k);
}

export const emptyProgress = (): Progress => ({ v: 1, done: {}, saved: {}, practice: {}, days: [], history: [], review: {}, updatedAt: 0 });

export const topicKey = (exam: ExamId, subject: string, topic: string) => `${exam}|${subject}|${topic}`;

/** Local calendar date (YYYY-MM-DD), so streaks follow the student's day, not UTC. */
export function dayKey(d = new Date()): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function streak(days: string[], today = new Date()): number {
  const set = new Set(days);
  const d = new Date(today);
  // A streak survives until the end of today: if today is not studied yet, count from yesterday.
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function coverage(exam: ExamId, syllabus: SyllabusTopic[], done: Record<string, boolean>) {
  const t = syllabus.length;
  const d = syllabus.filter((s) => done[topicKey(exam, s.subject, s.topic)]).length;
  return { total: t, done: d, pct: t ? Math.round((d / t) * 100) : 0 };
}

export function nextTopic(exam: ExamId, syllabus: SyllabusTopic[], done: Record<string, boolean>) {
  return syllabus.find((s) => !done[topicKey(exam, s.subject, s.topic)]) ?? null;
}

export function weakTopics(exam: ExamId, questions: QRef[], p: Pick<Progress, "history" | "practice">, limit = 5) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const m: Record<string, { t: number; ok: number }> = {};
  const add = (q: QRef | undefined, ok: boolean) => {
    if (!q) return;
    const e = (m[q.topic] ??= { t: 0, ok: 0 });
    e.t++;
    if (ok) e.ok++;
  };
  for (const h of p.history) if (h.exam === exam) for (const r of h.responses) if (r.choice !== null) add(byId.get(r.id), r.choice === byId.get(r.id)?.answer);
  for (const [id, ok] of Object.entries(p.practice)) add(byId.get(id), ok);
  return Object.entries(m)
    .filter(([, v]) => v.t >= 2)
    .map(([topic, v]) => ({ topic, accuracy: Math.round((v.ok / v.t) * 100), attempts: v.t }))
    .filter((w) => w.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit);
}

export function wrongInMocks(exam: ExamId, questions: QRef[], history: Attempt[]): string[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ids = history
    .filter((h) => h.exam === exam)
    .flatMap((h) => h.responses.filter((r) => r.choice !== null && byId.has(r.id) && r.choice !== byId.get(r.id)!.answer).map((r) => r.id));
  return [...new Set(ids)];
}

/** Merge two progress snapshots (device and cloud) without losing either side's work. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const older = newer === a ? b : a;
  const hist = new Map<string, Attempt>();
  for (const h of [...older.history, ...newer.history]) hist.set(h.id, h);
  return {
    v: 1,
    done: { ...older.done, ...newer.done },
    saved: { ...older.saved, ...newer.saved },
    practice: { ...older.practice, ...newer.practice },
    days: [...new Set([...older.days, ...newer.days])].sort(),
    history: [...hist.values()].sort((x, y) => x.at - y.at).slice(-200),
    review: mergeReview(older.review, newer.review),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

/* Per topic, keep whichever review was rated most recently, whichever device it came from. */
function mergeReview(a: Record<string, Review>, b: Record<string, Review>): Record<string, Review> {
  const out = { ...a };
  for (const [k, r] of Object.entries(b)) if (!out[k] || r.at >= out[k].at) out[k] = r;
  return out;
}

function sanitizeReview(x: unknown): Record<string, Review> {
  if (!x || typeof x !== "object" || Array.isArray(x)) return {};
  const out: Record<string, Review> = {};
  for (const [k, r] of Object.entries(x as Record<string, unknown>)) {
    const v = r as Partial<Review> | null;
    if (v && typeof v.b === "number" && typeof v.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.due) && typeof v.at === "number") out[k] = { b: v.b, due: v.due, at: v.at };
  }
  return out;
}

export function sanitizeProgress(raw: unknown): Progress {
  const p = emptyProgress();
  if (!raw || typeof raw !== "object") return p;
  const r = raw as Partial<Progress>;
  const rec = (x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, boolean>) : {});
  return {
    v: 1,
    done: rec(r.done),
    saved: rec(r.saved),
    practice: rec(r.practice),
    days: Array.isArray(r.days) ? r.days.filter((d) => typeof d === "string") : [],
    history: Array.isArray(r.history) ? r.history.filter((h) => h && typeof h === "object" && Array.isArray(h.responses)) : [],
    review: sanitizeReview(r.review),
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : 0,
  };
}
