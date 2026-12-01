import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { AffairsView } from "@/views/AffairsView";

export const metadata: Metadata = {
  title: "Daily current affairs",
  description: "Short, exam-focused current affairs explainers for SSC and UPSC with a quick one-question check.",
  alternates: { canonical: "/affairs" },
};

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <AffairsView affairs={c.affairs} />;
}
