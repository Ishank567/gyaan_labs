"use client";
import { useSearchParams } from "next/navigation";
import type { ExamContent, ExamId } from "@/lib/content/types";
import { useExam } from "@/lib/exam/context";
import { HomeView } from "./HomeView";
import { SyllabusView } from "./SyllabusView";
import { PracticeView } from "./PracticeView";
import { MockListView } from "./MockListView";
import { TestView } from "./TestView";
import { AffairsView } from "./AffairsView";
import { SavedView } from "./SavedView";

export type ViewName = "home" | "syllabus" | "practice" | "mock" | "test" | "affairs" | "saved";

/**
 * Used by the static Android build: every exam's content ships with the page and the
 * exam chosen on the device picks which one to show (the website does this on the server).
 */
export function ByExam({ view, data, mockId }: { view: ViewName; data: Record<ExamId, ExamContent>; mockId?: string }) {
  const { exam } = useExam();
  const c = data[exam];
  switch (view) {
    case "home":
      return <HomeView key={exam} exam={c.exam} syllabus={c.syllabus} questions={c.questions.map(({ id, topic, answer }) => ({ id, topic, answer }))} />;
    case "syllabus":
      return <SyllabusView key={exam} exam={c.exam} syllabus={c.syllabus} practiced={[...new Set(c.questions.map((q) => q.topic))]} />;
    case "practice":
      return <PracticeFromUrl c={c} />;
    case "mock":
      return <MockListView key={exam} exam={c.exam} mocks={c.mocks} />;
    case "test": {
      if (mockId === "drill") return <TestView key={`drill-${exam}`} exam={c.exam} mock={null} drill questions={c.questions} />;
      const owner = (Object.values(data) as ExamContent[]).find((x) => x.mocks.some((m) => m.id === mockId)) ?? c;
      const mock = owner.mocks.find((m) => m.id === mockId) ?? null;
      return <TestView key={mockId} exam={owner.exam} mock={mock} questions={owner.questions} />;
    }
    case "affairs":
      return <AffairsView key={exam} affairs={c.affairs} />;
    case "saved":
      return <SavedView key={exam} exam={c.exam} questions={c.questions} />;
  }
}

function PracticeFromUrl({ c }: { c: ExamContent }) {
  const sp = useSearchParams();
  const s = sp.get("subject");
  const t = sp.get("topic");
  const subject = s && c.exam.subjects.includes(s) ? s : null;
  const topic = t && c.questions.some((q) => q.topic === t) ? t : null;
  return <PracticeView key={`${c.exam.id}-${subject}-${topic}`} exam={c.exam} questions={c.questions} initial={{ subject, topic }} />;
}
