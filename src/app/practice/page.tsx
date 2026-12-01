import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { PracticeView } from "@/views/PracticeView";

export const metadata: Metadata = {
  title: "Practice questions with solutions",
  description: "Untimed SSC CGL and UPSC Prelims practice questions by subject and topic, with instant answers and clear explanations.",
  alternates: { canonical: "/practice" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ subject?: string; topic?: string }> }) {
  const [c, sp] = await Promise.all([currentExam().then(getExamContent), searchParams]);
  const subject = sp.subject && c.exam.subjects.includes(sp.subject) ? sp.subject : null;
  const topic = sp.topic && c.questions.some((q) => q.topic === sp.topic) ? sp.topic : null;
  return <PracticeView key={`${c.exam.id}-${subject}-${topic}`} exam={c.exam} questions={c.questions} initial={{ subject, topic }} />;
}
