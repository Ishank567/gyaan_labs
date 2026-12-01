import { describe, expect, it } from "vitest";
import { fmtClock, scoreTest } from "@/lib/scoring";
import type { Question } from "@/lib/content/types";

const q = (id: string, answer: number, subject = "Quant"): Question => ({ id, exam: "ssc", subject, topic: "T", question: "Q?", options: ["a", "b", "c", "d"], answer, explanation: "" });
const mock = { id: "m", name: "Mock", positive: 2, negative: 0.5 };

describe("scoreTest", () => {
  it("applies positive and negative marking and counts skips", () => {
    const qs = [q("1", 0), q("2", 1), q("3", 2, "English"), q("4", 3)];
    const r = scoreTest({ exam: "ssc", mock, questions: qs, answers: { "1": 0, "2": 0, "3": 2 }, timeUsedMs: 1000, at: 1 });
    expect(r.correct).toBe(2);
    expect(r.wrong).toBe(1);
    expect(r.skipped).toBe(1);
    expect(r.score).toBe(3.5);
    expect(r.max).toBe(8);
    expect(r.pct).toBe(44);
    expect(r.accuracy).toBe(67);
    expect(r.sections.Quant).toEqual({ n: 3, ok: 1, score: 1.5 });
    expect(r.sections.English).toEqual({ n: 1, ok: 1, score: 2 });
    expect(r.responses.find((x) => x.id === "4")?.choice).toBeNull();
  });
  it("never reports a negative percentage and handles UPSC 0.66 negatives without float noise", () => {
    const r = scoreTest({ exam: "upsc", mock: { ...mock, negative: 0.66 }, questions: [q("1", 0), q("2", 0), q("3", 0)], answers: { "1": 1, "2": 1, "3": 1 }, timeUsedMs: 0 });
    expect(r.score).toBe(-1.98);
    expect(r.pct).toBe(0);
    expect(r.accuracy).toBe(0);
  });
  it("answer index 0 counts as answered", () => {
    const r = scoreTest({ exam: "ssc", mock, questions: [q("1", 0)], answers: { "1": 0 }, timeUsedMs: 0 });
    expect(r.correct).toBe(1);
  });
});

describe("fmtClock", () => {
  it("formats and clamps", () => {
    expect(fmtClock(61_000)).toBe("01:01");
    expect(fmtClock(-5)).toBe("00:00");
    expect(fmtClock(500)).toBe("00:01");
  });
});
