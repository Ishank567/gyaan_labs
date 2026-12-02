import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { ReviseView } from "@/views/ReviseView";

export const metadata: Metadata = { title: "Revise mistakes", robots: { index: false } };

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <ReviseView key={c.exam.id} exam={c.exam} questions={c.questions} />;
}
