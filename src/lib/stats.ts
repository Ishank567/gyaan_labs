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
  /** Daily quiz results: correct answers out of DAILY_SIZE, keyed like "upsc|2026-12-02". */
  quiz: Record<string, number>;
  /** Mock mistake tags, keyed like "<attemptId>|<questionId>": "s" silly mistake, "c" concept gap. */
  tags: Record<string, MistakeTag>;
  updatedAt: number;
}

export type MistakeTag = "s" | "c";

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

export const emptyProgress = (): Progress => ({ v: 1, done: {}, saved: {}, practice: {}, days: [], history: [], review: {}, quiz: {}, tags: {}, updatedAt: 0 });

/* ---------- Wrong-answer revision ----------
   A question answered wrongly anywhere (practice, daily quiz, mock) joins the same spaced-review
   store as notes topics, under the key "q|<id>". It comes back after 1, 3 and 7 days; a wrong answer
   on revision restarts it at 1 day, and a right answer at the 7-day step marks it learnt. */
export const qKey = (id: string) => `q|${id}`;
/** Box value for a learnt question; its due date never arrives. */
export const LEARNT = 99;
const NEVER = "9999-12-31";

export function recordAnswers(review: Record<string, Review>, results: { id: string; ok: boolean }[], now = new Date()): Record<string, Review> {
  const out = { ...review };
  const today = dayKey(now);
  for (const { id, ok } of results) {
    const k = qKey(id);
    const prev = out[k];
    if (!ok) out[k] = scheduleReview(prev && prev.b !== LEARNT ? prev : undefined, 0, now);
    // A right answer only counts once the question is due, so early luck does not skip a step.
    else if (prev && prev.b !== LEARNT && prev.due <= today) out[k] = prev.b >= 2 ? { b: LEARNT, due: NEVER, at: now.getTime() } : scheduleReview(prev, 2, now);
  }
  return out;
}

/** Question ids due for revision today, most overdue first. */
export const dueQuestions = (review: Record<string, Review>, today = new Date()) => dueReviews(review, today).filter((k) => k.startsWith("q|")).map((k) => k.slice(2));

/** Questions in revision that are not yet learnt (due now or later). */
export const inRevision = (review: Record<string, Review>) => Object.entries(review).filter(([k, r]) => k.startsWith("q|") && r.b !== LEARNT).length;

/* ---------- Daily quiz ---------- */
export const DAILY_SIZE = 10;
export const quizKey = (exam: ExamId, day = dayKey()) => `${exam}|${day}`;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** Small seeded PRNG (mulberry32), so everyone gets the same quiz on a given day. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Today's quiz: a shuffle seeded by exam and date, preferring questions not yet attempted,
 * then spreading across subjects so one subject does not take all ten places.
 */
export function dailyPick<Q extends { id: string; subject: string }>(questions: Q[], exam: ExamId, day: string, attempted: Record<string, boolean> = {}, n = DAILY_SIZE): Q[] {
  const r = rng(hash(`${exam}|${day}`));
  const order = questions.map((q) => ({ q, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.q);
  // Round-robin across subjects, first over unattempted questions, then over the rest.
  const spread = (list: Q[]) => {
    const bySubject = new Map<string, Q[]>();
    for (const q of list) bySubject.set(q.subject, [...(bySubject.get(q.subject) ?? []), q]);
    const lists = [...bySubject.values()];
    const out: Q[] = [];
    for (let k = 0; out.length < list.length; k++) for (const l of lists) if (k < l.length) out.push(l[k]);
    return out;
  };
  const out = [...spread(order.filter((q) => !(q.id in attempted))), ...spread(order.filter((q) => q.id in attempted))].slice(0, n);
  return out;
}

/** Consecutive days with a finished daily quiz for this exam. */
export const quizStreak = (quiz: Record<string, number>, exam: ExamId, today = new Date()) =>
  streak(Object.keys(quiz).filter((k) => k.startsWith(`${exam}|`)).map((k) => k.slice(exam.length + 1)), today);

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
    quiz: mergeMax(older.quiz, newer.quiz),
    tags: { ...older.tags, ...newer.tags },
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

/* Per topic, keep whichever review was rated most recently, whichever device it came from. */
function mergeReview(a: Record<string, Review>, b: Record<string, Review>): Record<string, Review> {
  const out = { ...a };
  for (const [k, r] of Object.entries(b)) if (!out[k] || r.at >= out[k].at) out[k] = r;
  return out;
}

function mergeMax(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
}

function sanitizeMap<T>(x: unknown, ok: (v: unknown) => v is T): Record<string, T> {
  if (!x || typeof x !== "object" || Array.isArray(x)) return {};
  return Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, v]) => ok(v))) as Record<string, T>;
}
const isCount = (v: unknown): v is number => typeof v === "number" && v >= 0 && v <= 100;
const isTag = (v: unknown): v is MistakeTag => v === "s" || v === "c";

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
    quiz: sanitizeMap(r.quiz, isCount),
    tags: sanitizeMap(r.tags, isTag),
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : 0,
  };
}
