import { Suspense } from "react";
import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";

export const metadata = { title: "Practice" };

export default function Page() {
  return (
    <Suspense fallback={<div className="card muted">Loading…</div>}>
      <ByExam view="practice" data={allContent()} />
    </Suspense>
  );
}
