"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { coverage, nextTopic, streak, weakTopics, type QRef } from "@/lib/stats";
import type { Exam, SyllabusTopic } from "@/lib/content/types";
import { Hero3D } from "@/components/hero3d/Hero3D";
import { CountUp } from "@/components/CountUp";
import { Spark } from "@/components/Charts";
import { EmptyState } from "@/components/Art";
import { TodayCards } from "@/components/study/TodayCards";

export function HomeView({ exam, syllabus, questions }: { exam: Exam; syllabus: SyllabusTopic[]; questions: QRef[] }) {
  const { progress, ready, user } = useProgress();
  const c = coverage(exam.id, syllabus, progress.done);
  const hist = progress.history.filter((h) => h.exam === exam.id);
  const sample = hist.length === 0;
  const pts = sample ? [38, 44, 41, 52, 58] : hist.slice(-8).map((h) => h.pct);
  const weak = weakTopics(exam.id, questions, progress);
  const next = nextTopic(exam.id, syllabus, progress.done);
  const st = streak(progress.days);
  const practiceHref = (t: SyllabusTopic) =>
    questions.some((q) => q.topic === t.topic) ? `/practice?topic=${encodeURIComponent(t.topic)}` : `/practice?subject=${encodeURIComponent(t.subject)}`;

  return (
    <>
      <section className="hero hero3d">
        <Hero3D />
        <div className="hero-text">
          <p className="eyebrow">{exam.full}</p>
          <h1>Today&apos;s plan for {exam.name}</h1>
          <p>Study one topic, practise it, then take a short mock. {user ? "Your progress syncs to your account." : "Your progress is saved on this device."}</p>
        </div>
      </section>
      <TodayCards exam={exam.id} questionIds={questions.map((q) => q.id)} />
      <div className="grid3" key={ready ? "r" : "l"}>
        <div className="card stat">
          <b>
            <CountUp to={st} />
            <svg className={`flame ${st ? "on" : ""}`} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.3 2.5 1.6 0 2.4-1.3 2.2-3.2C17.6 10.6 19 13 19 15.5 19 19.1 15.9 22 12 22s-7-2.9-7-6.5C5 10.4 10.8 7.8 12 2z" fill="var(--yellow)" />
              <path d="M12 13c.5 1.6-1 2.3-1 3.6 0 .9.7 1.6 1.5 1.6 1.2 0 1.9-1 1.7-2.4.8.7 1.3 1.7 1.3 2.6 0 1.9-1.6 3.1-3.5 3.1s-3.5-1.3-3.5-3.1c0-2.5 2.6-3.6 3.5-5.4z" fill="var(--accent)" />
            </svg>
          </b>
          <small>Day study streak</small>
        </div>
        <div className="card stat">
          <b><CountUp to={c.pct} suffix="%" /></b>
          <small>Syllabus covered ({c.done}/{c.total} topics)</small>
        </div>
        <div className="card stat">
          <b>{hist.length ? `${hist[hist.length - 1].pct}%` : "–"}</b>
          <small>Last mock score</small>
        </div>
      </div>
      <div className="grid2">
        <div className="card">
          <p className="eyebrow">Next up</p>
          {next ? (
            <>
              <h2 className="h3" style={{ margin: "var(--s2) 0 var(--s1)" }}>{next.topic}</h2>
              <p className="muted" style={{ margin: "0 0 12px" }}>{next.subject}</p>
              <div className="row">
                <Link className="btn primary" href={practiceHref(next)}>Practise this topic</Link>
                <Link className="btn ghost" href="/syllabus">Open syllabus</Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="h3" style={{ margin: "var(--s2) 0" }}>Syllabus complete</h2>
              <p className="muted">Take full mocks to keep your edge.</p>
            </>
          )}
        </div>
        <div className="card">
          <p className="eyebrow">Mock score trend</p>
          {sample && <span className="sample">Example data. Take a mock to see your own.</span>}
          <Spark points={pts} />
        </div>
      </div>
      <div className="card">
        <p className="eyebrow">Weak topics</p>
        {weak.length ? (
          <div className="row" style={{ marginTop: 8 }}>
            {weak.map((w) => (
              <Link key={w.topic} href={`/practice?topic=${encodeURIComponent(w.topic)}`} className="pill bad" style={{ textDecoration: "none", minHeight: 32, display: "inline-flex", alignItems: "center" }}>
                {w.topic} · {w.accuracy}%
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState art="emptyWeak" title="No weak topics yet" text="Answer a few questions and your weakest topics will show here." />
        )}
      </div>
      <div className="card">
        <p className="eyebrow">Exam pattern</p>
        <div className="tablewrap">
          <table className="pattern">
            <thead><tr><th scope="col">Section</th><th scope="col">Questions</th><th scope="col">Marks</th></tr></thead>
            <tbody>{exam.pattern.map((r) => <tr key={r.section}><td>{r.section}</td><td>{r.questions}</td><td>{r.marks}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="muted" style={{ margin: "10px 0 0", fontSize: 13 }}>{exam.duration} · {exam.marking}</p>
      </div>
    </>
  );
}
