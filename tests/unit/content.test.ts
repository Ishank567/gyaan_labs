import { describe, expect, it } from "vitest";
import { AFFAIRS, EXAMS, MOCKS, QUESTIONS, SYLLABUS, bundledContent } from "@/lib/content/bundled";
import { affairSchema, parseQuestionCsv, questionSchema } from "@/lib/content/schema";

describe("bundled content integrity", () => {
  it("every question is valid with a unique id", () => {
    const ids = new Set<string>();
    for (const q of QUESTIONS) {
      expect(questionSchema.safeParse(q).success, q.id).toBe(true);
      expect(ids.has(q.id), `duplicate ${q.id}`).toBe(false);
      ids.add(q.id);
      expect(new Set(q.options).size, `duplicate options in ${q.id}`).toBe(4);
    }
  });
  it("questions use the exam's subjects and syllabus topics", () => {
    for (const q of QUESTIONS) {
      const exam = EXAMS.find((e) => e.id === q.exam)!;
      expect(exam.subjects, q.id).toContain(q.subject);
      expect(SYLLABUS.some((s) => s.exam === q.exam && s.subject === q.subject && s.topic === q.topic), `${q.id} topic "${q.topic}" not in syllabus`).toBe(true);
    }
  });
  it("mocks only reference questions from their own exam", () => {
    for (const m of MOCKS) {
      expect(m.questionIds.length).toBeGreaterThan(0);
      for (const id of m.questionIds) expect(QUESTIONS.find((q) => q.id === id)?.exam, `${m.id} -> ${id}`).toBe(m.exam);
    }
  });
  it("affairs are valid", () => {
    for (const a of AFFAIRS) expect(affairSchema.safeParse(a).success, a.id).toBe(true);
  });
  it("bundledContent filters by exam", () => {
    const c = bundledContent("upsc");
    expect(c.questions.every((q) => q.exam === "upsc")).toBe(true);
    expect(c.syllabus.length).toBeGreaterThan(0);
  });
});

describe("parseQuestionCsv", () => {
  it("parses quoted cells with commas and reports bad rows", () => {
    const csv = 'id,exam,subject,topic,question,A,B,C,D,answer,explanation\nq-1,ssc,Quant,Ratio,"What is 1:2, doubled?",1:2,2:4,1:4,2:1,A,"Same ratio"\nq-2,ssc,Quant,Ratio,Bad?,a,b,c,d,E,';
    const r = parseQuestionCsv(csv);
    expect(r.ok).toHaveLength(1);
    expect(r.ok[0].question).toBe("What is 1:2, doubled?");
    expect(r.errors[0]).toMatch(/Row 3/);
  });
});
