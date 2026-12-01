import "server-only";
import { GS } from "./index";
import type { ReviewItem } from "@/components/notes/ReviewQueue";

/** Every GS topic as a review-queue entry; keys match GuidedStudy's reviewKey. */
export const reviewItems = (): ReviewItem[] =>
  GS.subjects.flatMap((s) => s.topics.map((t) => ({ k: `gs|${s.id}|${t.id}`, title: t.title, subject: s.name, href: `/notes/gs/${s.id}#${t.id}` })));
