import type { ExamId, Mock, Question } from "./content/types";

/** ms: time spent on the question during the test (absent on attempts saved before v1.4). */
export interface Response { id: string; choice: number | null; ms?: number }
export interface SectionScore { n: number; ok: number; score: number }
export interface Attempt {
  id: string;
  exam: ExamId;
  mockId: string;
  name: string;
  at: number;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  skipped: number;
  pct: number;
  accuracy: number;
  timeUsedMs: number;
  responses: Response[];
  sections: Record<string, SectionScore>;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function scoreTest(args: {
  exam: ExamId;
  mock: Pick<Mock, "id" | "name" | "positive" | "negative">;
  questions: Question[];
  answers: Record<string, number | undefined>;
  timeUsedMs: number;
  /** Milliseconds spent on each question, by id. */
  times?: Record<string, number>;
  at?: number;
  id?: string;
}): Attempt {
  const { mock, questions, answers } = args;
  let correct = 0, wrong = 0;
  const sections: Record<string, SectionScore> = {};
  const responses: Response[] = [];
  for (const q of questions) {
    const a = answers[q.id];
    const sec = (sections[q.subject] ??= { n: 0, ok: 0, score: 0 });
    sec.n++;
    const ms = args.times?.[q.id];
    responses.push({ id: q.id, choice: a === undefined ? null : a, ...(ms !== undefined ? { ms: Math.round(ms) } : {}) });
    if (a === undefined) continue;
    if (a === q.answer) { correct++; sec.ok++; sec.score = round2(sec.score + mock.positive); }
    else { wrong++; sec.score = round2(sec.score - mock.negative); }
  }
  const score = round2(correct * mock.positive - wrong * mock.negative);
  const max = round2(questions.length * mock.positive);
  return {
    id: args.id ?? `${mock.id}-${args.at ?? Date.now()}`,
    exam: args.exam,
    mockId: mock.id,
    name: mock.name,
    at: args.at ?? Date.now(),
    score,
    max,
    correct,
    wrong,
    skipped: questions.length - correct - wrong,
    pct: max > 0 ? Math.max(0, Math.round((score / max) * 100)) : 0,
    accuracy: correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 0,
    timeUsedMs: Math.max(0, args.timeUsedMs),
    responses,
    sections,
  };
}

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
