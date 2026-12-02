import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Revise mistakes" };

export default function Page() {
  return <ByExam view="revise" data={allContent()} />;
}
