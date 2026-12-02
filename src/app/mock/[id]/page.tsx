import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { TestView } from "@/views/TestView";

export const metadata: Metadata = { title: "Test", robots: { index: false } };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const [{ id }, sp, c] = await Promise.all([params, searchParams, currentExam().then(getExamContent)]);
  if (id === "drill") return <TestView key={sp.from ?? "drill"} exam={c.exam} mock={null} drill drillFrom={sp.from ?? null} questions={c.questions} />;
  const mock = c.mocks.find((m) => m.id === id);
  if (!mock) notFound();
  const ids = new Set(mock.questionIds);
  return <TestView key={mock.id} exam={c.exam} mock={mock} questions={c.questions.filter((q) => ids.has(q.id))} />;
}
