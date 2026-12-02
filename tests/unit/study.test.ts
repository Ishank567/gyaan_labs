import { describe, expect, it } from "vitest";
import { dailyPick, dayKey, dueQuestions, emptyProgress, inRevision, LEARNT, mergeProgress, qKey, quizStreak, recordAnswers, sanitizeProgress } from "@/lib/stats";
import { analyze, tagCounts } from "@/lib/analysis";
import { scoreTest } from "@/lib/scoring";
import { highlight, search, snippet } from "@/lib/search/match";
import type { SearchItem } from "@/lib/search/types";
import { reminderTimes } from "@/lib/reminders";
import { QUESTIONS } from "@/lib/content/bundled";

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h);

describe("wrong-answer revision", () => {
  it("brings a missed question back after 1, 3 and 7 days, then marks it learnt", () => {
    let r = recordAnswers({}, [{ id: "a", ok: false }], at(2026, 12, 1));
    expect(r[qKey("a")]).toMatchObject({ b: 0, due: "2026-12-02" });
    // A right answer before it is due does not move it on.
    expect(recordAnswers(r, [{ id: "a", ok: true }], at(2026, 12, 1))).toEqual(r);
    r = recordAnswers(r, [{ id: "a", ok: true }], at(2026, 12, 2));
    expect(r[qKey("a")]).toMatchObject({ b: 1, due: "2026-12-05" });
    r = recordAnswers(r, [{ id: "a", ok: true }], at(2026, 12, 5));
    expect(r[qKey("a")]).toMatchObject({ b: 2, due: "2026-12-12" });
    r = recordAnswers(r, [{ id: "a", ok: true }], at(2026, 12, 12));
    expect(r[qKey("a")].b).toBe(LEARNT);
    expect(dueQuestions(r, at(2027, 6, 1))).toEqual([]);
    expect(inRevision(r)).toBe(0);
  });
  it("restarts at one day after a wrong answer on revision, even once learnt", () => {
    let r = recordAnswers({}, [{ id: "a", ok: false }], at(2026, 12, 1));
    r = recordAnswers(r, [{ id: "a", ok: true }], at(2026, 12, 2));
    r = recordAnswers(r, [{ id: "a", ok: false }], at(2026, 12, 5));
    expect(r[qKey("a")]).toMatchObject({ b: 0, due: "2026-12-06" });
  });
  it("ignores right answers to questions never missed, and leaves notes topics alone", () => {
    const notes = { "gs|polity|p1": { b: 0, due: "2026-12-01", at: 1 } };
    const r = recordAnswers(notes, [{ id: "z", ok: true }], at(2026, 12, 1));
    expect(r).toEqual(notes);
    expect(dueQuestions(recordAnswers(notes, [{ id: "y", ok: false }], at(2026, 11, 30)), at(2026, 12, 1))).toEqual(["y"]);
  });
});

describe("daily quiz", () => {
  const qs = QUESTIONS.filter((q) => q.exam === "upsc");
  it("is the same all day and changes the next day", () => {
    const a = dailyPick(qs, "upsc", "2026-12-02").map((q) => q.id);
    expect(a).toHaveLength(10);
    expect(new Set(a).size).toBe(10);
    expect(dailyPick(qs, "upsc", "2026-12-02").map((q) => q.id)).toEqual(a);
    expect(dailyPick(qs, "upsc", "2026-12-03").map((q) => q.id)).not.toEqual(a);
  });
  it("prefers questions not attempted yet and spreads subjects", () => {
    const attempted = Object.fromEntries(qs.slice(0, qs.length - 12).map((q) => [q.id, true]));
    const pick = dailyPick(qs, "upsc", "2026-12-02", attempted);
    expect(pick.every((q) => !(q.id in attempted))).toBe(true);
    const all = dailyPick(qs, "upsc", "2026-12-02");
    expect(new Set(all.map((q) => q.subject)).size).toBeGreaterThan(3);
  });
  it("copes with fewer questions than a full quiz", () => expect(dailyPick(qs.slice(0, 4), "upsc", "2026-12-02")).toHaveLength(4));
  it("counts the quiz streak per exam", () => {
    const quiz = { "upsc|2026-12-01": 7, "upsc|2026-12-02": 9, "ssc|2026-11-30": 5 };
    expect(quizStreak(quiz, "upsc", at(2026, 12, 2))).toBe(2);
    expect(quizStreak(quiz, "ssc", at(2026, 12, 2))).toBe(0);
  });
  it("merges and sanitizes quiz results and mistake tags", () => {
    const a = { ...emptyProgress(), quiz: { "upsc|2026-12-01": 4 }, tags: { "t|a": "s" as const }, updatedAt: 1 };
    const b = { ...emptyProgress(), quiz: { "upsc|2026-12-01": 7, "upsc|2026-12-02": 3 }, tags: { "t|b": "c" as const }, updatedAt: 2 };
    const m = mergeProgress(a, b);
    expect(m.quiz).toEqual({ "upsc|2026-12-01": 7, "upsc|2026-12-02": 3 });
    expect(m.tags).toEqual({ "t|a": "s", "t|b": "c" });
    expect(sanitizeProgress({ quiz: { x: 3, y: "bad" }, tags: { a: "s", b: "x" } })).toMatchObject({ quiz: { x: 3 }, tags: { a: "s" } });
    expect(sanitizeProgress({}).quiz).toEqual({});
  });
});

describe("reminders", () => {
  const pref = { on: true, hour: 19, minute: 0 };
  it("schedules a week ahead, starting today if the time has not passed", () => {
    const t = reminderTimes(pref, false, at(2026, 12, 2, 9));
    expect(t).toHaveLength(7);
    expect(dayKey(t[0])).toBe("2026-12-02");
    expect(t[0].getHours()).toBe(19);
  });
  it("skips today once the quiz is done or the time has passed", () => {
    expect(dayKey(reminderTimes(pref, true, at(2026, 12, 2, 9))[0])).toBe("2026-12-03");
    expect(dayKey(reminderTimes(pref, false, at(2026, 12, 2, 20))[0])).toBe("2026-12-03");
  });
});

describe("mock analysis", () => {
  const qs = [
    { id: "a", exam: "ssc" as const, subject: "Quant", topic: "Ratio", question: "Q1", options: ["1", "2", "3", "4"], answer: 0, explanation: "" },
    { id: "b", exam: "ssc" as const, subject: "Quant", topic: "Ratio", question: "Q2", options: ["1", "2", "3", "4"], answer: 1, explanation: "" },
    { id: "c", exam: "ssc" as const, subject: "English", topic: "Idioms", question: "Q3", options: ["1", "2", "3", "4"], answer: 2, explanation: "" },
  ];
  const r = scoreTest({ exam: "ssc", mock: { id: "m", name: "M", positive: 2, negative: 0.5 }, questions: qs, answers: { a: 0, b: 3 }, times: { a: 20000, b: 40000, c: 5000 }, timeUsedMs: 65000, at: 1 });
  it("records time per question in the attempt", () => expect(r.responses.map((x) => x.ms)).toEqual([20000, 40000, 5000]));
  it("breaks down accuracy and time by subject", () => {
    const a = analyze(r, qs);
    expect(a.bySubject).toEqual([
      { subject: "Quant", n: 2, right: 1, wrong: 1, skipped: 0, accuracy: 50, avgMs: 30000 },
      { subject: "English", n: 1, right: 0, wrong: 0, skipped: 1, accuracy: null, avgMs: 5000 },
    ]);
    expect(a.wrongIds).toEqual(["b"]);
    expect(a.slowest[0].id).toBe("b");
    expect(a.avgRightMs).toBe(20000);
    expect(a.avgWrongMs).toBe(40000);
  });
  it("handles attempts saved before timing existed", () => {
    const old = { responses: r.responses.map(({ id, choice }) => ({ id, choice })) };
    expect(analyze(old, qs).timed).toBe(false);
  });
  it("counts silly and concept tags", () => expect(tagCounts("x", ["a", "b", "c"], { "x|a": "s", "x|b": "c", "y|c": "s" })).toEqual({ silly: 1, concept: 1, untagged: 1 }));
});

describe("search", () => {
  const items: SearchItem[] = [
    { k: "note", exams: null, title: "Fundamental Rights", sub: "GS notes · Polity", text: "Articles 12 to 35 guarantee rights against the State.", href: "/n1" },
    { k: "q", exams: ["upsc"], title: "Which Article abolishes untouchability?", sub: "UPSC · Polity · Fundamental Rights", text: "14 · 15 · 17 · 19", href: "/p", ans: "17" },
    { k: "q", exams: ["ssc"], title: "Rights of a citizen", sub: "SSC · GA", text: "", href: "/p2" },
    { k: "topic", exams: ["upsc"], title: "Monetary policy", sub: "UPSC syllabus · Economy", text: "Repo rate, CRR", href: "/s" },
  ];
  it("requires every word and ranks title matches first", () => {
    const h = search(items, "fundamental rights", { exam: "upsc" });
    expect(h.map((x) => x.item.href)).toEqual(["/n1", "/p"]);
  });
  it("filters by exam and kind", () => {
    expect(search(items, "rights", { exam: "ssc" }).map((x) => x.item.href).sort()).toEqual(["/n1", "/p2"]);
    expect(search(items, "rights", { exam: "upsc", kind: "q" }).map((x) => x.item.href)).toEqual(["/p"]);
    expect(search(items, "repo", { exam: "upsc" })[0].item.href).toBe("/s");
    expect(search(items, " ")).toEqual([]);
  });
  it("highlights and trims", () => {
    expect(highlight("Repo rate", "rate")).toEqual([{ s: "Repo ", m: false }, { s: "rate", m: true }]);
    expect(snippet("a".repeat(300) + " target " + "b".repeat(300), "target")).toContain("target");
  });
});
