import type { Question } from "./content/types";
import type { Attempt } from "./scoring";
import type { MistakeTag } from "./stats";

export type Status = "right" | "wrong" | "skipped";
export interface QRow { id: string; n: number; subject: string; topic: string; status: Status; ms: number | null }
export interface SubjectRow { subject: string; n: number; right: number; wrong: number; skipped: number; accuracy: number | null; avgMs: number | null }

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

/** Per-question and per-subject breakdown of one mock attempt. */
export function analyze(attempt: Pick<Attempt, "responses">, questions: Pick<Question, "id" | "subject" | "topic" | "answer">[]) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const rows: QRow[] = [];
  attempt.responses.forEach((r, i) => {
    const q = byId.get(r.id);
    if (!q) return;
    const status: Status = r.choice === null ? "skipped" : r.choice === q.answer ? "right" : "wrong";
    rows.push({ id: r.id, n: i + 1, subject: q.subject, topic: q.topic, status, ms: typeof r.ms === "number" ? r.ms : null });
  });
  const subjects = new Map<string, QRow[]>();
  for (const r of rows) subjects.set(r.subject, [...(subjects.get(r.subject) ?? []), r]);
  const bySubject: SubjectRow[] = [...subjects].map(([subject, rs]) => {
    const right = rs.filter((r) => r.status === "right").length, wrong = rs.filter((r) => r.status === "wrong").length;
    return {
      subject, n: rs.length, right, wrong, skipped: rs.length - right - wrong,
      accuracy: right + wrong ? Math.round((right / (right + wrong)) * 100) : null,
      avgMs: avg(rs.flatMap((r) => (r.ms === null ? [] : [r.ms]))),
    };
  });
  const timed = rows.some((r) => r.ms !== null);
  const msOf = (s: Status) => avg(rows.filter((r) => r.status === s && r.ms !== null).map((r) => r.ms!));
  return {
    rows,
    bySubject,
    timed,
    avgMs: avg(rows.flatMap((r) => (r.ms === null ? [] : [r.ms]))),
    avgRightMs: msOf("right"),
    avgWrongMs: msOf("wrong"),
    slowest: timed ? [...rows].filter((r) => r.ms !== null).sort((a, b) => b.ms! - a.ms!).slice(0, 3) : [],
    wrongIds: rows.filter((r) => r.status === "wrong").map((r) => r.id),
  };
}

export const tagKey = (attemptId: string, qid: string) => `${attemptId}|${qid}`;

export function tagCounts(attemptId: string, wrongIds: string[], tags: Record<string, MistakeTag>) {
  let silly = 0, concept = 0;
  for (const id of wrongIds) {
    const t = tags[tagKey(attemptId, id)];
    if (t === "s") silly++;
    else if (t === "c") concept++;
  }
  return { silly, concept, untagged: wrongIds.length - silly - concept };
}

export const fmtSec = (ms: number | null) => (ms === null ? "–" : ms < 60000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`);
