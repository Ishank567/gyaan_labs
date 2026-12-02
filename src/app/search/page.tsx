import type { Metadata } from "next";
import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { searchIndex } from "@/lib/search";
import { SearchView } from "@/views/SearchView";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function Page() {
  const c = await getExamContent(await currentExam());
  return <SearchView key={c.exam.id} items={searchIndex([c])} />;
}
