import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { MockListView } from "@/views/MockListView";

export const metadata: Metadata = {
  title: "Mock tests",
  description: "Timed SSC CGL and UPSC Prelims mock tests with real negative marking, an OMR-style answer sheet and section-wise analysis.",
  alternates: { canonical: "/mock" },
};

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <MockListView exam={c.exam} mocks={c.mocks} />;
}
