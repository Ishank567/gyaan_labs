import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { DailyView } from "@/views/DailyView";

export const metadata: Metadata = { title: "Daily quiz", robots: { index: false } };

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <DailyView key={c.exam.id} exam={c.exam} questions={c.questions} />;
}
