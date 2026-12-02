import { allContent } from "@/lib/content/all";
import { searchIndex } from "@/lib/search";
import { SearchView } from "@/views/SearchView";

export const metadata = { title: "Search" };

export default function Page() {
  const all = allContent();
  return <SearchView items={searchIndex([all.ssc, all.upsc])} />;
}
