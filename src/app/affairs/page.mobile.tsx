import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Daily current affairs" };

export default function Page() {
  return <ByExam view="affairs" data={allContent()} />;
}
