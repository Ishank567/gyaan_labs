import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Daily quiz" };

export default function Page() {
  return <ByExam view="daily" data={allContent()} />;
}
