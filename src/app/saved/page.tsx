import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { SavedView } from "@/views/SavedView";

export const metadata: Metadata = { title: "Saved for revision", robots: { index: false } };

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <SavedView exam={c.exam} questions={c.questions} />;
}
