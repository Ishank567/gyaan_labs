import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { ProgressView } from "@/views/ProgressView";

export const metadata: Metadata = { title: "Your progress", robots: { index: false } };

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <ProgressView key={c.exam.id} exam={c.exam} syllabus={c.syllabus} questions={c.questions.map(({ id, subject, answer }) => ({ id, subject, answer }))} />;
}
