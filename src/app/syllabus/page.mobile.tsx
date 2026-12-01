import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Syllabus tracker" };

export default function Page() {
  return <ByExam view="syllabus" data={allContent()} />;
}
