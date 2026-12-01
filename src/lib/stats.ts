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
  updatedAt: number;
}

export const emptyProgress = (): Progress => ({ v: 1, done: {}, saved: {}, practice: {}, days: [], history: [], updatedAt: 0 });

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
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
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
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : 0,
  };
}
