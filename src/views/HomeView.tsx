"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { coverage, dayKey, dueReviews, nextTopic, streak, weakTopics, type QRef } from "@/lib/stats";
import type { Exam, SyllabusTopic } from "@/lib/content/types";
import { notesHref } from "@/lib/notes/links";
import { Hero3D } from "@/components/hero3d/Hero3D";
import { CountUp } from "@/components/CountUp";
import { Spark } from "@/components/Charts";
import { EmptyState } from "@/components/Art";
import { Icon, type IconName } from "@/components/Icons";
import { TodayCards } from "@/components/study/TodayCards";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Late night study" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function lastWeek(days: string[]) {
  const set = new Set(days);
  return Array.from({ length: 7 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - k));
    return { key: dayKey(d), on: set.has(dayKey(d)), today: k === 6, label: d.toLocaleDateString("en-IN", { weekday: "short" }) };
  });
}

export function HomeView({ exam, syllabus, questions }: { exam: Exam; syllabus: SyllabusTopic[]; questions: QRef[] }) {
  const { progress, ready, user } = useProgress();
  const c = coverage(exam.id, syllabus, progress.done);
  const hist = progress.history.filter((h) => h.exam === exam.id);
  const sample = hist.length === 0;
  const pts = sample ? [38, 44, 41, 52, 58] : hist.slice(-8).map((h) => h.pct);
  const weak = weakTopics(exam.id, questions, progress);
  const next = nextTopic(exam.id, syllabus, progress.done);
  const st = streak(progress.days);
  const week = lastWeek(progress.days);
  const due = exam.id === "upsc" ? dueReviews(progress.review).length : 0;
  const practiceHref = (t: SyllabusTopic) =>
    questions.some((q) => q.topic === t.topic) ? `/practice?topic=${encodeURIComponent(t.topic)}` : `/practice?subject=${encodeURIComponent(t.subject)}`;
  const learnHref = next ? notesHref(exam.id, next.topic) ?? "/syllabus" : "/syllabus";
  const last = hist[hist.length - 1];

  /* Today's plan. New daily items (a daily quiz, mistake revision) slot in here as more rows. */
  const tasks: { icon: IconName; title: string; sub: string; href: string }[] = [
    ...(next ? [{ icon: "notes" as const, title: `Learn: ${next.topic}`, sub: `${next.subject} · read the notes, then tick it off`, href: learnHref }] : []),
    { icon: "practice", title: "Practise 10 questions", sub: next ? `On ${next.topic}, with instant solutions` : "Mixed subjects, with instant solutions", href: next ? practiceHref(next) : "/practice" },
    due > 0
      ? { icon: "review", title: `Review ${due} topic${due > 1 ? "s" : ""} due today`, sub: "Spaced review keeps notes in memory", href: "/notes" }
      : { icon: "saved", title: "Revise saved questions", sub: "Starred questions and mock mistakes", href: "/saved" },
    { icon: "mock", title: "Take a timed mock", sub: `Real marking: ${exam.marking}`, href: "/mock" },
  ];

  return (
    <>
      <section className="hero hero3d">
        <Hero3D />
        <div className="hero-text">
          <p className="eyebrow" suppressHydrationWarning>{greeting()}</p>
          <h1>Today&apos;s plan for {exam.name}</h1>
          <p>{user ? "Your progress syncs to your account." : "Your progress is saved on this device."}</p>
        </div>
      </section>

      <TodayCards exam={exam.id} questionIds={questions.map((q) => q.id)} />
      <div className="bento" key={ready ? "r" : "l"}>
        <div className="card widget stat-w">
          <p className="eyebrow">Streak</p>
          <div className="dot-num w-num" aria-hidden="true">
            <CountUp to={st} />
            <svg className={`flame ${st ? "on" : ""}`} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.3 2.5 1.6 0 2.4-1.3 2.2-3.2C17.6 10.6 19 13 19 15.5 19 19.1 15.9 22 12 22s-7-2.9-7-6.5C5 10.4 10.8 7.8 12 2z" fill="var(--gold)" />
              <path d="M12 13c.5 1.6-1 2.3-1 3.6 0 .9.7 1.6 1.5 1.6 1.2 0 1.9-1 1.7-2.4.8.7 1.3 1.7 1.3 2.6 0 1.9-1.6 3.1-3.5 3.1s-3.5-1.3-3.5-3.1c0-2.5 2.6-3.6 3.5-5.4z" fill="var(--accent)" />
            </svg>
          </div>
          <p className="w-lab">{st === 1 ? "1 day" : `${st} days`} in a row</p>
          <div className="week" role="img" aria-label={`Studied on ${week.filter((d) => d.on).length} of the last 7 days`}>
            {week.map((d) => <i key={d.key} className={`${d.on ? "on" : ""}${d.today ? " today" : ""}`} title={d.label} />)}
          </div>
        </div>
        <div className="card widget stat-w">
          <p className="eyebrow">Syllabus</p>
          <div className="dot-num w-num" aria-hidden="true"><CountUp to={c.pct} suffix="%" /></div>
          <p className="w-lab">Syllabus covered ({c.done}/{c.total} topics)</p>
          <div className="bar accent" aria-hidden="true"><i style={{ width: `${c.pct}%` }} /></div>
        </div>
        <div className="card widget stat-w">
          <p className="eyebrow">Last mock</p>
          <div className="dot-num w-num" aria-hidden="true">{last ? <>{last.pct}<small>%</small></> : <span className="dim">--</span>}</div>
          <p className="w-lab">{last ? `${last.name}` : "Last mock score: none yet"}</p>
          {last && <span className="sr">Last mock score {last.pct} percent</span>}
        </div>

        <div className="card widget w-next w-wide">
          <p className="eyebrow">Next up</p>
          {next ? (
            <>
              <div>
                <h2>{next.topic}</h2>
                <p className="muted" style={{ margin: "4px 0 0" }}>{next.subject}{next.weight ? ` · ${next.weight} PYQ weight` : ""}</p>
              </div>
              <div className="row">
                <Link className="btn primary" href={practiceHref(next)}>Practise this topic</Link>
                <Link className="btn ghost" href={learnHref}>{learnHref === "/syllabus" ? "Open syllabus" : "Read notes"}</Link>
              </div>
            </>
          ) : (
            <>
              <h2>Syllabus complete</h2>
              <p className="muted" style={{ margin: 0 }}>Take full mocks to keep your edge.</p>
            </>
          )}
        </div>
        <div className="card widget">
          <p className="eyebrow">Trend</p>
          <Spark points={pts} />
          {sample && <span className="sample">Example data. Take a mock to see your own.</span>}
        </div>

        <div className="card w-full" style={{ paddingBottom: 8 }}>
          <h2 className="eyebrow">Today&apos;s plan</h2>
          <ul className="list tasks" style={{ marginTop: 8 }}>
            {tasks.map((t) => (
              <li key={t.title}>
                <Link href={t.href}>
                  <span className="li-ic"><Icon name={t.icon} size={22} /></span>
                  <span className="li-t">{t.title}<small>{t.sub}</small></span>
                  <Icon name="chevron" size={18} className="li-chev" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card w-full">
          <h2 className="eyebrow">Weak topics</h2>
          {weak.length ? (
            <div className="chips" style={{ marginTop: 12, flexWrap: "wrap" }}>
              {weak.map((w) => (
                <Link key={w.topic} href={`/practice?topic=${encodeURIComponent(w.topic)}`} className="chip bad">
                  {w.topic} · {w.accuracy}%
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState art="emptyWeak" title="No weak topics yet" text="Answer a few questions and your weakest topics will show here." />
          )}
        </div>

        <details className="card fold w-full">
          <summary>
            <h2 className="eyebrow">Exam pattern</h2>
            <span className="muted" style={{ fontSize: 13 }}>{exam.duration}</span>
            <Icon name="chevron" size={18} className="li-chev" />
          </summary>
          <div className="tablewrap" style={{ marginTop: 8 }}>
            <table className="pattern">
              <thead><tr><th scope="col">Section</th><th scope="col">Questions</th><th scope="col">Marks</th></tr></thead>
              <tbody>{exam.pattern.map((r) => <tr key={r.section}><td>{r.section}</td><td>{r.questions}</td><td>{r.marks}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted" style={{ margin: "10px 0 0", fontSize: 13 }}>{exam.duration} · {exam.marking}</p>
        </details>
      </div>
    </>
  );
}
