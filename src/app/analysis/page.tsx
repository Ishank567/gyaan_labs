import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { AnalysisView } from "@/views/AnalysisView";

export const metadata: Metadata = { title: "Mock analysis", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string }> }) {
  const [c, sp] = await Promise.all([currentExam().then(getExamContent), searchParams]);
  return <AnalysisView key={`${c.exam.id}-${sp.a}`} exam={c.exam} questions={c.questions} initial={sp.a ?? null} />;
}
