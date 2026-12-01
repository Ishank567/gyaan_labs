"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { wrongInMocks } from "@/lib/stats";
import type { Exam, Question } from "@/lib/content/types";
import { EmptyState } from "@/components/Art";

export function SavedView({ exam, questions }: { exam: Exam; questions: Question[] }) {
  const { progress, update, toast } = useProgress();
  const qs = questions.filter((q) => progress.saved[q.id]);
  const wrong = wrongInMocks(exam.id, questions, progress.history);
  const remove = (id: string) => { update((p) => ({ ...p, saved: { ...p.saved, [id]: false } })); toast("Removed"); };
  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Saved for revision</h1>
        <p className="muted">Questions you starred, and ones you got wrong in mocks.</p>
      </section>
      <div className="card">
        <h2 className="eyebrow">Starred ({qs.length})</h2>
        {qs.length ? (
          qs.map((q) => (
            <div className="topic" style={{ paddingInline: 0 }} key={q.id}>
              <div className="t">
                {q.question.split("\n")[0]}
                <div className="note">Answer: {q.options[q.answer]}</div>
              </div>
              <button type="button" className="linkbtn" onClick={() => remove(q.id)} aria-label={`Remove: ${q.question.slice(0, 60)}`}>Remove</button>
            </div>
          ))
        ) : (
          <EmptyState art="emptySaved" title="Nothing saved yet" text="Tap ☆ Save on any practice question to keep it here for revision." />
        )}
      </div>
      <div className="card">
        <h2 className="eyebrow">Wrong in mocks ({wrong.length})</h2>
        {wrong.length ? (
          <>
            <p className="muted" style={{ margin: "6px 0 12px" }}>Re-attempt them as a quick drill.</p>
            <Link className="btn primary" href="/mock/drill">Drill {wrong.length} question{wrong.length > 1 ? "s" : ""}</Link>
          </>
        ) : (
          <EmptyState art="emptyMock" title="No mistakes to review" text="Questions you miss in a mock land here so you can drill them again." />
        )}
      </div>
    </>
  );
}
