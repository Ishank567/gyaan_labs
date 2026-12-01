import "server-only";
import { unstable_cache } from "next/cache";
import { publicClient } from "@/lib/supabase/server";
import { bundledContent } from "./bundled";
import type { Affair, Exam, ExamContent, ExamId, Mock, Question, SyllabusTopic } from "./types";

export const CONTENT_TAG = "content";

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapQuestion = (r: any): Question => ({
  id: r.id, exam: r.exam, subject: r.subject, topic: r.topic, question: r.question,
  options: r.options, answer: r.answer, explanation: r.explanation ?? "",
});

async function fromSupabase(exam: ExamId): Promise<ExamContent | null> {
  const sb = publicClient();
  if (!sb) return null;
  const [e, s, q, m, a] = await Promise.all([
    sb.from("exams").select("*").eq("id", exam).single(),
    sb.from("syllabus_topics").select("*").eq("exam", exam).order("sort_order"),
    sb.from("questions").select("*").eq("exam", exam).eq("status", "published").order("id"),
    sb.from("mocks").select("*").eq("exam", exam).eq("published", true).order("id"),
    sb.from("affairs").select("*").contains("exams", [exam]).eq("published", true).order("published_on", { ascending: false }).limit(30),
  ]);
  const err = e.error || s.error || q.error || m.error || a.error;
  if (err) {
    console.error("[content] Supabase read failed, using bundled content:", err.message);
    return null;
  }
  const ex: Exam = {
    id: e.data.id, name: e.data.name, full: e.data.full_name, duration: e.data.duration,
    marking: e.data.marking, subjects: e.data.subjects, pattern: e.data.pattern,
  };
  return {
    exam: ex,
    syllabus: (s.data ?? []).map((r: any): SyllabusTopic => ({
      exam: r.exam, subject: r.subject, topic: r.topic, note: r.note ?? "", weight: r.weight, order: r.sort_order,
    })),
    questions: (q.data ?? []).map(mapQuestion),
    mocks: (m.data ?? []).map((r: any): Mock => ({
      id: r.id, exam: r.exam, name: r.name, minutes: r.minutes, positive: Number(r.positive),
      negative: Number(r.negative), questionIds: r.question_ids,
    })),
    affairs: (a.data ?? []).map((r: any): Affair => ({
      id: r.id, category: r.category, title: r.title, body: r.body, check: r.check_question,
      exams: r.exams, publishedOn: r.published_on, source: r.source,
    })),
  };
}

const cached = unstable_cache(async (exam: ExamId) => (await fromSupabase(exam)) ?? bundledContent(exam), ["exam-content"], {
  tags: [CONTENT_TAG],
  revalidate: 600,
});

export async function getExamContent(exam: ExamId): Promise<ExamContent> {
  try {
    return await cached(exam);
  } catch {
    return bundledContent(exam);
  }
}
