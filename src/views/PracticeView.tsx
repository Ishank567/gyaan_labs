"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useProgress } from "@/lib/progress/provider";
import type { Exam, Question } from "@/lib/content/types";
import { QuestionCard } from "@/components/QuestionCard";
import { haptic } from "@/lib/haptics";

export function PracticeView({ exam, questions, initial }: { exam: Exam; questions: Question[]; initial: { subject: string | null; topic: string | null } }) {
  const { progress, update, touchDay, toast } = useProgress();
  const router = useRouter();
  const path = usePathname();
  const [subject, setSubject] = useState<string | null>(initial.subject);
  const [topic, setTopic] = useState<string | null>(initial.topic);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);

  const set = useMemo(() => questions.filter((q) => (!subject || q.subject === subject) && (!topic || q.topic === topic)), [questions, subject, topic]);
  const idx = i < set.length ? i : 0;
  const q = set[idx];

  const syncUrl = (s: string | null, t: string | null) => {
    const sp = new URLSearchParams();
    if (s) sp.set("subject", s);
    if (t) sp.set("topic", t);
    router.replace(sp.size ? `${path}?${sp}` : path, { scroll: false });
  };
  const go = (n: number) => { setI(n); setPick(null); };

  const answer = (choice: number) => {
    if (!q || pick !== null) return;
    setPick(choice);
    haptic(choice === q.answer ? "success" : "error");
    update((p) => ({ ...p, practice: { ...p.practice, [q.id]: choice === q.answer } }));
    touchDay();
  };
  const toggleSave = (id: string) => {
    const on = !progress.saved[id];
    update((p) => ({ ...p, saved: { ...p.saved, [id]: on } }));
    toast(on ? "Saved for revision" : "Removed");
  };

  const pickSubject = (s: string | null) => { setSubject(s); setTopic(null); go(0); syncUrl(s, null); };
  const answeredHere = set.filter((x) => x.id in progress.practice);
  const rightHere = answeredHere.filter((x) => progress.practice[x.id]).length;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Practice</h1>
        <p className="muted">Untimed. Pick an answer to see the solution right away.</p>
      </section>
      <div style={{ display: "grid", gap: 12 }}>
        <div className="chips" role="group" aria-label="Filter by subject">
          <button type="button" className="chip" aria-pressed={!subject} onClick={() => pickSubject(null)}>All subjects</button>
          {exam.subjects.map((s) => (
            <button type="button" key={s} className="chip" aria-pressed={subject === s} onClick={() => pickSubject(s)}>{s}</button>
          ))}
        </div>
        {topic && (
          <div className="row">
            <span className="pill">
              Topic: {topic}
              <button type="button" className="linkbtn" style={{ minHeight: 32, padding: "0 4px" }} aria-label="Clear topic filter" onClick={() => { setTopic(null); go(0); syncUrl(subject, null); }}>✕</button>
            </span>
          </div>
        )}
        {set.length > 0 && (
          <div className="qprog">
            <div className="row">
              <span className="muted" aria-live="polite" style={{ fontVariantNumeric: "tabular-nums" }}>Question {idx + 1} of {set.length}</span>
              <span className="muted" style={{ fontVariantNumeric: "tabular-nums" }}>{rightHere}/{answeredHere.length} right in this set</span>
            </div>
            <div className="bar accent" aria-hidden="true"><i style={{ width: `${((idx + 1) / set.length) * 100}%`, transition: "width .4s var(--ease)" }} /></div>
          </div>
        )}
      </div>
      {q ? (
        <QuestionCard key={q.id} q={q} pick={pick} reveal saved={!!progress.saved[q.id]} onPick={answer} onToggleSave={() => toggleSave(q.id)} />
      ) : (
        <div className="card muted">No questions for this filter yet.</div>
      )}
      {q && (
        <div className="actionbar">
          <button type="button" className="btn" disabled={idx === 0} onClick={() => go(Math.max(0, idx - 1))}>Previous</button>
          <button type="button" className="btn primary" onClick={() => go((idx + 1) % set.length)}>{idx === set.length - 1 ? "Start over" : "Next question"}</button>
        </div>
      )}
    </>
  );
}
