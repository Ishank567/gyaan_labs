"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useProgress } from "@/lib/progress/provider";
import type { Exam, Question } from "@/lib/content/types";
import { QuestionCard } from "@/components/QuestionCard";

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
    update((p) => ({ ...p, practice: { ...p.practice, [q.id]: choice === q.answer } }));
    touchDay();
  };
  const toggleSave = (id: string) => {
    const on = !progress.saved[id];
    update((p) => ({ ...p, saved: { ...p.saved, [id]: on } }));
    toast(on ? "Saved for revision" : "Removed");
  };

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Practice</h1>
        <p className="muted">Untimed. Pick an answer to see the solution right away.</p>
      </section>
      <div className="row">
        <label htmlFor="psub" className="muted" style={{ fontSize: 13 }}>Subject</label>
        <select id="psub" className="btn" style={{ fontWeight: 500 }} value={subject ?? ""} onChange={(e) => { const s = e.target.value || null; setSubject(s); setTopic(null); go(0); syncUrl(s, null); }}>
          <option value="">All subjects</option>
          {exam.subjects.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {topic && (
          <span className="pill">
            {topic}{" "}
            <button type="button" className="linkbtn" aria-label="Clear topic filter" onClick={() => { setTopic(null); go(0); syncUrl(subject, null); }}>✕</button>
          </span>
        )}
        <span className="muted" style={{ marginLeft: "auto", fontSize: 13, fontVariantNumeric: "tabular-nums" }} aria-live="polite">
          {set.length ? `Question ${idx + 1} of ${set.length}` : ""}
        </span>
      </div>
      {q ? (
        <QuestionCard key={q.id} q={q} pick={pick} reveal saved={!!progress.saved[q.id]} onPick={answer} onToggleSave={() => toggleSave(q.id)} />
      ) : (
        <div className="card muted">No questions for this filter yet.</div>
      )}
      {q && (
        <div className="row actions">
          <button type="button" className="btn" disabled={idx === 0} onClick={() => go(Math.max(0, idx - 1))}>Previous</button>
          <button type="button" className="btn primary" onClick={() => go((idx + 1) % set.length)}>{idx === set.length - 1 ? "Start over" : "Next question"}</button>
        </div>
      )}
    </>
  );
}
