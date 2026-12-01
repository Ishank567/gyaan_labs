import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export default function Page() {
  return <ByExam view="home" data={allContent()} />;
}
