import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Your progress" };

export default function Page() {
  return <ByExam view="progress" data={allContent()} />;
}
