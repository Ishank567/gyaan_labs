import type { ExamId } from "@/lib/content/types";

export type SearchKind = "q" | "note" | "topic" | "affair";
/** One searchable entry. exams: which exams it belongs to (null for notes, which serve both). */
export interface SearchItem {
  k: SearchKind;
  exams: ExamId[] | null;
  title: string;
  sub: string;
  text: string;
  href: string;
  /** Questions only: the answer and explanation, shown on demand. */
  ans?: string;
}
