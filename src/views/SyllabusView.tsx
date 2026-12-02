"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { topicKey } from "@/lib/stats";
import type { Exam, SyllabusTopic } from "@/lib/content/types";
import { Cover } from "@/components/Art";
import { notesHref } from "@/lib/notes/links";

export function SyllabusView({ exam, syllabus, practiced }: { exam: Exam; syllabus: SyllabusTopic[]; practiced: string[] }) {
  const { progress, update, touchDay, toast } = useProgress();
  const hasQ = new Set(practiced);
  const groups = new Map<string, SyllabusTopic[]>();
  for (const t of syllabus) groups.set(t.subject, [...(groups.get(t.subject) ?? []), t]);

  const toggle = (k: string, on: boolean) => {
    update((p) => ({ ...p, done: { ...p.done, [k]: on } }));
    if (on) { touchDay(); toast("Marked as studied"); }
  };

  const jump = (subject: string) => {
    const el = document.getElementById(`subj-${subject.replace(/\W/g, "")}`) as HTMLDetailsElement | null;
    if (!el) return;
    el.open = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.querySelector("summary")?.focus({ preventScroll: true });
  };

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Syllabus tracker</h1>
        <p className="muted">Tick a topic when you have studied it. Open the full notes for a topic, or practise its questions.</p>
      </section>
      {(() => {
        const done = syllabus.filter((t) => progress.done[topicKey(exam.id, t.subject, t.topic)]).length;
        const pct = syllabus.length ? Math.round((done / syllabus.length) * 100) : 0;
        return (
          <div className="card widget">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
              <div>
                <p className="eyebrow">Overall</p>
                <p className="w-lab" style={{ marginTop: 6 }}>{done} of {syllabus.length} topics studied</p>
              </div>
              <span className="dot-num w-num" aria-hidden="true">{pct}<small>%</small></span>
            </div>
            <div className="bar accent" role="progressbar" aria-label="Syllabus progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
          </div>
        );
      })()}
      <nav className="subj-grid" aria-label="Subjects">
        {[...groups.entries()].map(([subject, topics]) => {
          const d = topics.filter((t) => progress.done[topicKey(exam.id, subject, t.topic)]).length;
          const pct = Math.round((d / topics.length) * 100);
          return (
            <button type="button" key={subject} className="subj-card" onClick={() => jump(subject)} aria-label={`${subject}: ${d} of ${topics.length} topics studied`}>
              <Cover subject={subject} size={36} />
              <span className="sc-name">{subject}</span>
              <span className="dot-num sc-num" aria-hidden="true">{d}<small>/{topics.length}</small></span>
              <span className="bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
            </button>
          );
        })}
      </nav>
      <div>
        {[...groups.entries()].map(([subject, topics]) => {
          const d = topics.filter((t) => progress.done[topicKey(exam.id, subject, t.topic)]).length;
          const pct = Math.round((d / topics.length) * 100);
          const slug = subject.replace(/\W/g, "");
          return (
            <details className="subj" id={`subj-${slug}`} key={subject} open={d < topics.length}>
              <summary>
                <Cover subject={subject} size={40} />
                <h2 className="h3" style={{ fontSize: "var(--t-md)", marginRight: "auto" }}>{subject}</h2>
                <span className="muted" style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}>{d}/{topics.length}</span>
                <div className="bar" style={{ width: 80 }} role="progressbar" aria-label={`${subject} progress`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${pct}%` }} />
                </div>
              </summary>
              {topics.map((t, i) => {
                const k = topicKey(exam.id, subject, t.topic);
                const id = `tp-${exam.id}-${slug}-${i}`;
                const notes = notesHref(exam.id, t.topic);
                return (
                  <div className="topic" key={t.topic}>
                    <input type="checkbox" id={id} checked={!!progress.done[k]} onChange={(e) => toggle(k, e.target.checked)} />
                    <div className="t">
                      <label htmlFor={id}>{t.topic}</label>
                      {t.weight && (
                        <span className={`pill ${t.weight === "High" ? "bad" : ""}`} style={{ marginLeft: 6, fontSize: 11, padding: "1px 7px" }}>{t.weight} PYQ weight</span>
                      )}
                      {t.note && <div className="note">{t.note}</div>}
                    </div>
                    {notes && <Link className="linkbtn notes-link" href={notes} aria-label={`Notes on ${t.topic}`}>Notes</Link>}
                    {hasQ.has(t.topic) && (
                      <Link className="linkbtn" href={`/practice?topic=${encodeURIComponent(t.topic)}`} aria-label={`Practise ${t.topic}`}>Practise</Link>
                    )}
                  </div>
                );
              })}
            </details>
          );
        })}
      </div>
    </>
  );
}
