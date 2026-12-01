import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Saved for revision" };

export default function Page() {
  return <ByExam view="saved" data={allContent()} />;
}
