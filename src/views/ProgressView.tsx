"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { coverage, dayKey, quizStreak, streak, topicKey, DAILY_SIZE } from "@/lib/stats";
import type { Exam, Question, SyllabusTopic } from "@/lib/content/types";
import { Spark } from "@/components/Charts";
import { Cover } from "@/components/Art";
import { EmptyState } from "@/components/Art";

const WEEKS = 15;

type QLite = Pick<Question, "id" | "subject" | "answer">;

/** Accuracy per subject across practice, the daily quiz/revision (stored in practice) and mocks. */
function bySubject(exam: Exam, questions: QLite[], practice: Record<string, boolean>, history: { exam: string; responses: { id: string; choice: number | null }[] }[]) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const m = new Map<string, { n: number; ok: number }>(exam.subjects.map((s) => [s, { n: 0, ok: 0 }]));
  const add = (q: QLite | undefined, ok: boolean) => { if (!q) return; const e = m.get(q.subject) ?? { n: 0, ok: 0 }; e.n++; if (ok) e.ok++; m.set(q.subject, e); };
  for (const [id, ok] of Object.entries(practice)) add(byId.get(id), ok);
  for (const h of history) if (h.exam === exam.id) for (const r of h.responses) if (r.choice !== null) add(byId.get(r.id), r.choice === byId.get(r.id)?.answer);
  return [...m.entries()].map(([subject, v]) => ({ subject, ...v, pct: v.n ? Math.round((v.ok / v.n) * 100) : null }));
}

export function ProgressView({ exam, syllabus, questions }: { exam: Exam; syllabus: SyllabusTopic[]; questions: QLite[] }) {
  const { progress, ready } = useProgress();
  const studied = new Set(progress.days);
  const st = streak(progress.days);
  const qst = quizStreak(progress.quiz, exam.id);
  const hist = progress.history.filter((h) => h.exam === exam.id);
  const subj = bySubject(exam, questions, progress.practice, progress.history);
  const answered = subj.reduce((a, s) => a + s.n, 0);
  const right = subj.reduce((a, s) => a + s.ok, 0);
  const cov = coverage(exam.id, syllabus, progress.done);

  // Heatmap: WEEKS columns of Monday-first weeks, ending this week.
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  const cells = Array.from({ length: WEEKS * 7 }, (_, k) => {
    const d = new Date(start); d.setDate(start.getDate() + k);
    return { k: dayKey(d), on: studied.has(dayKey(d)), future: d > today };
  });
  const activeDays = cells.filter((c) => c.on).length;

  // Daily quiz: last 14 days
  const quiz = Array.from({ length: 14 }, (_, k) => {
    const d = new Date(today); d.setDate(today.getDate() - (13 - k));
    const v = progress.quiz[`${exam.id}|${dayKey(d)}`];
    return { k: dayKey(d), v: v ?? null, label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
  });

  const covBy = exam.subjects.map((s) => {
    const ts = syllabus.filter((t) => t.subject === s);
    const d = ts.filter((t) => progress.done[topicKey(exam.id, s, t.topic)]).length;
    return { s, d, n: ts.length };
  }).filter((x) => x.n);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Your progress</h1>
        <p className="muted">Your study days, quiz scores, mock trend, and accuracy and coverage by subject.</p>
      </section>

      <div className="bento" key={ready ? "r" : "l"}>
        <div className="card widget stat-w"><p className="eyebrow">Streak</p><div className="dot-num w-num">{st}</div><p className="w-lab">study days in a row</p></div>
        <div className="card widget stat-w"><p className="eyebrow">Quiz</p><div className="dot-num w-num">{qst}</div><p className="w-lab">daily quizzes in a row</p></div>
        <div className="card widget stat-w"><p className="eyebrow">Accuracy</p><div className="dot-num w-num">{answered ? Math.round((right / answered) * 100) : "--"}{answered ? <small>%</small> : null}</div><p className="w-lab">{answered} questions answered</p></div>

        <section className="card w-full" aria-labelledby="pg-cal">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="eyebrow" id="pg-cal">Study calendar</h2>
            <span className="muted" style={{ fontSize: 13 }}>{activeDays} active days in {WEEKS} weeks</span>
          </div>
          <div className="heat" role="img" aria-label={`Studied on ${activeDays} of the last ${WEEKS} weeks' days`}>
            {cells.map((c) => <i key={c.k} className={`${c.on ? "on" : ""}${c.future ? " future" : ""}${c.k === dayKey(today) ? " today" : ""}`} />)}
          </div>
          <div className="heat-days" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div>
        </section>

        <section className="card w-half" aria-labelledby="pg-quiz">
          <h2 className="eyebrow" id="pg-quiz">Daily quiz, last 14 days</h2>
          <div className="bars" role="img" aria-label={`Daily quiz scores: ${quiz.filter((q) => q.v !== null).map((q) => `${q.label} ${q.v} of ${DAILY_SIZE}`).join(", ") || "none yet"}`}>
            {quiz.map((q) => (
              <span key={q.k} className={q.v === null ? "none" : ""} style={{ height: `${q.v === null ? 6 : Math.max(8, (q.v / DAILY_SIZE) * 100)}%` }} title={`${q.label}: ${q.v ?? "–"}`} />
            ))}
          </div>
          <div className="row" style={{ justifyContent: "space-between", fontSize: 12 }}><span className="muted">{quiz[0].label}</span><span className="muted">Today</span></div>
          {quiz.every((q) => q.v === null) && <p className="w-lab" style={{ marginTop: 8 }}>No quizzes yet. <Link href="/daily">Take today&apos;s quiz</Link>.</p>}
        </section>

        <section className="card w-half" aria-labelledby="pg-mock">
          <h2 className="eyebrow" id="pg-mock">Mock scores</h2>
          {hist.length ? <Spark points={hist.slice(-10).map((h) => h.pct)} /> : <EmptyState art="emptyMock" title="No mocks yet" text="Your score trend appears after your first mock." />}
          {hist.length > 0 && <Link className="w-link" href="/analysis">Open mock analysis</Link>}
        </section>

        <section className="card w-full" aria-labelledby="pg-acc">
          <h2 className="eyebrow" id="pg-acc">Accuracy by subject</h2>
          <ul className="hbars">
            {subj.map((s) => (
              <li key={s.subject}>
                <Cover subject={s.subject} size={30} />
                <span className="hb-l">{s.subject}<small>{s.n ? `${s.ok}/${s.n} right` : "Not tried yet"}</small></span>
                <span className="hb-bar" aria-hidden="true"><i className={s.pct === null ? "" : s.pct >= 70 ? "good" : s.pct < 40 ? "bad" : ""} style={{ width: `${s.pct ?? 0}%` }} /></span>
                <b className="hb-v">{s.pct === null ? "–" : `${s.pct}%`}</b>
                {s.n > 0 && s.pct !== null && s.pct < 60 && <Link className="sr" href={`/practice?subject=${encodeURIComponent(s.subject)}`}>Practise {s.subject}</Link>}
              </li>
            ))}
          </ul>
        </section>

        <section className="card w-full" aria-labelledby="pg-cov">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="eyebrow" id="pg-cov">Syllabus covered</h2>
            <span className="muted" style={{ fontSize: 13 }}>{cov.done}/{cov.total} topics · {cov.pct}%</span>
          </div>
          <ul className="hbars">
            {covBy.map((x) => (
              <li key={x.s}>
                <Cover subject={x.s} size={30} />
                <span className="hb-l">{x.s}<small>{x.d}/{x.n} topics</small></span>
                <span className="hb-bar" aria-hidden="true"><i className="acc" style={{ width: `${Math.round((x.d / x.n) * 100)}%` }} /></span>
                <b className="hb-v">{Math.round((x.d / x.n) * 100)}%</b>
              </li>
            ))}
          </ul>
          <Link className="w-link" href="/syllabus">Open syllabus</Link>
        </section>
      </div>
    </>
  );
}
