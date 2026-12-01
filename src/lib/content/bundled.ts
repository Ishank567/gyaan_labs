import examsJson from "@content/exams.json";
import syllabusJson from "@content/syllabus.json";
import questionsJson from "@content/questions.json";
import mocksJson from "@content/mocks.json";
import affairsJson from "@content/affairs.json";
import type { Affair, Exam, ExamContent, ExamId, Mock, Question, SyllabusTopic } from "./types";

export const EXAMS = examsJson as Exam[];
export const SYLLABUS = syllabusJson as SyllabusTopic[];
export const QUESTIONS = questionsJson as Question[];
export const MOCKS = mocksJson as Mock[];
export const AFFAIRS = affairsJson as Affair[];

export function bundledContent(exam: ExamId): ExamContent {
  const e = EXAMS.find((x) => x.id === exam);
  if (!e) throw new Error(`Unknown exam ${exam}`);
  return {
    exam: e,
    syllabus: SYLLABUS.filter((s) => s.exam === exam).sort((a, b) => a.order - b.order),
    questions: QUESTIONS.filter((q) => q.exam === exam),
    mocks: MOCKS.filter((m) => m.exam === exam),
    affairs: AFFAIRS.filter((a) => a.exams.includes(exam)).sort((a, b) => b.publishedOn.localeCompare(a.publishedOn)),
  };
}
