export type ExamId = "ssc" | "upsc";
export const EXAM_IDS: readonly ExamId[] = ["ssc", "upsc"] as const;
export const isExamId = (v: unknown): v is ExamId => v === "ssc" || v === "upsc";

export interface Exam {
  id: ExamId;
  name: string;
  full: string;
  duration: string;
  marking: string;
  subjects: string[];
  pattern: { section: string; questions: number; marks: number }[];
}

export interface SyllabusTopic {
  exam: ExamId;
  subject: string;
  topic: string;
  note: string;
  weight: "High" | "Medium" | "Low" | null;
  order: number;
}

export interface Question {
  id: string;
  exam: ExamId;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Mock {
  id: string;
  exam: ExamId;
  name: string;
  minutes: number;
  positive: number;
  negative: number;
  questionIds: string[];
}

export interface Affair {
  id: string;
  category: string;
  title: string;
  body: string;
  check: { question: string; options: string[]; answer: number };
  exams: ExamId[];
  publishedOn: string;
  source: string | null;
}

export interface ExamContent {
  exam: Exam;
  syllabus: SyllabusTopic[];
  questions: Question[];
  mocks: Mock[];
  affairs: Affair[];
}
