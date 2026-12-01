import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Mock tests" };

export default function Page() {
  return <ByExam view="mock" data={allContent()} />;
}
