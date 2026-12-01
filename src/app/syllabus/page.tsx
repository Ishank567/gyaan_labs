import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { SyllabusView } from "@/views/SyllabusView";

export const metadata: Metadata = {
  title: "Syllabus tracker",
  description: "Topic-by-topic SSC CGL and UPSC Prelims syllabus with revision notes and PYQ weightage. Tick topics as you study.",
  alternates: { canonical: "/syllabus" },
};

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <SyllabusView exam={c.exam} syllabus={c.syllabus} practiced={[...new Set(c.questions.map((q) => q.topic))]} />;
}
