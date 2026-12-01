import { describe, expect, it } from "vitest";
import { coverage, dayKey, dueReviews, emptyProgress, mergeProgress, nextTopic, sanitizeProgress, scheduleReview, streak, topicKey, weakTopics, wrongInMocks } from "@/lib/stats";
import type { Attempt } from "@/lib/scoring";
import type { SyllabusTopic } from "@/lib/content/types";

const day = (offset: number, base = new Date(2026, 11, 10)) => { const d = new Date(base); d.setDate(d.getDate() + offset); return dayKey(d); };

describe("streak", () => {
  const today = new Date(2026, 11, 10, 9);
  it("counts consecutive days ending today", () => expect(streak([day(0), day(-1), day(-2), day(-4)], today)).toBe(3));
  it("keeps yesterday's streak alive until today ends", () => expect(streak([day(-1), day(-2)], today)).toBe(2));
  it("is zero after a missed day", () => expect(streak([day(-2)], today)).toBe(0));
});

const syl: SyllabusTopic[] = [
  { exam: "ssc", subject: "Quant", topic: "Percentage", note: "", weight: null, order: 0 },
  { exam: "ssc", subject: "Quant", topic: "Ratio", note: "", weight: null, order: 1 },
];
describe("coverage and nextTopic", () => {
  it("tracks done topics", () => {
    const done = { [topicKey("ssc", "Quant", "Percentage")]: true };
    expect(coverage("ssc", syl, done)).toEqual({ total: 2, done: 1, pct: 50 });
    expect(nextTopic("ssc", syl, done)?.topic).toBe("Ratio");
  });
});

const qs = [{ id: "a", topic: "Percentage", answer: 0 }, { id: "b", topic: "Percentage", answer: 1 }, { id: "c", topic: "Ratio", answer: 2 }];
const attempt = (id: string, at: number, responses: Attempt["responses"]): Attempt => ({ id, exam: "ssc", mockId: "m", name: "M", at, score: 0, max: 0, correct: 0, wrong: 0, skipped: 0, pct: 0, accuracy: 0, timeUsedMs: 0, responses, sections: {} });

describe("weakTopics and wrongInMocks", () => {
  it("flags topics under 60% with at least two attempts", () => {
    const p = { history: [attempt("x", 1, [{ id: "a", choice: 1 }, { id: "b", choice: 0 }, { id: "c", choice: 2 }])], practice: { c: true } };
    expect(weakTopics("ssc", qs, p)).toEqual([{ topic: "Percentage", accuracy: 0, attempts: 2 }]);
    expect(wrongInMocks("ssc", qs, p.history)).toEqual(["a", "b"]);
  });
});

describe("spaced review", () => {
  const now = new Date(2026, 11, 2, 9);
  it("schedules by rating: again restarts, hard repeats, good and easy move up", () => {
    expect(scheduleReview(undefined, 2, now)).toMatchObject({ b: 0, due: "2026-12-03" });
    expect(scheduleReview(undefined, 3, now)).toMatchObject({ b: 1, due: "2026-12-05" });
    const r = { b: 2, due: "2026-12-02", at: 0 };
    expect(scheduleReview(r, 0, now).b).toBe(0);
    expect(scheduleReview(r, 1, now).b).toBe(2);
    expect(scheduleReview(r, 2, now)).toMatchObject({ b: 3, due: "2026-12-18" });
    expect(scheduleReview({ b: 5, due: "", at: 0 }, 3, now).b).toBe(5);
  });
  it("lists due topics, most overdue first", () => {
    const rv = { a: { b: 0, due: "2026-12-02", at: 0 }, b: { b: 0, due: "2026-11-20", at: 0 }, c: { b: 0, due: "2026-12-09", at: 0 } };
    expect(dueReviews(rv, now)).toEqual(["b", "a"]);
  });
});

describe("mergeProgress", () => {
  it("unions both sides and de-duplicates attempts", () => {
    const a = { ...emptyProgress(), done: { x: true }, days: ["2026-12-01"], history: [attempt("h1", 1, [])], updatedAt: 5 };
    const b = { ...emptyProgress(), done: { x: false, y: true }, days: ["2026-12-02"], history: [attempt("h1", 1, []), attempt("h2", 2, [])], updatedAt: 9 };
    const m = mergeProgress(a, b);
    expect(m.done).toEqual({ x: false, y: true });
    expect(m.days).toEqual(["2026-12-01", "2026-12-02"]);
    expect(m.history.map((h) => h.id)).toEqual(["h1", "h2"]);
    expect(m.updatedAt).toBe(9);
  });
  it("keeps the most recently rated review for each topic", () => {
    const a = { ...emptyProgress(), review: { t1: { b: 2, due: "2026-12-10", at: 100 }, t2: { b: 0, due: "2026-12-02", at: 50 } }, updatedAt: 9 };
    const b = { ...emptyProgress(), review: { t1: { b: 0, due: "2026-12-03", at: 200 } }, updatedAt: 5 };
    expect(mergeProgress(a, b).review).toEqual({ t1: { b: 0, due: "2026-12-03", at: 200 }, t2: { b: 0, due: "2026-12-02", at: 50 } });
  });
  it("sanitizes junk input", () => {
    expect(sanitizeProgress("nope")).toEqual(emptyProgress());
    expect(sanitizeProgress({ review: { ok: { b: 1, due: "2026-12-05", at: 1 }, bad: { b: "x" }, bad2: { b: 1, due: "soon", at: 1 } } }).review).toEqual({ ok: { b: 1, due: "2026-12-05", at: 1 } });
    expect(sanitizeProgress({ done: [], days: [1, "2026-01-01"], history: [{}] }).days).toEqual(["2026-01-01"]);
  });
});
