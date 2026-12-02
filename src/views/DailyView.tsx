"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { DAILY_SIZE, dailyPick, dayKey, dueQuestions, quizKey, quizStreak, recordAnswers } from "@/lib/stats";
import { readPref, syncReminders } from "@/lib/reminders";
import type { Exam, Question } from "@/lib/content/types";
import { QuizRun, type QuizResult } from "@/components/study/QuizRun";
import { ReminderSettings } from "@/components/study/ReminderSettings";
import { CountUp } from "@/components/CountUp";
import "@/styles/study.css";

/** Last 7 days as a row of dots: which days had a finished quiz. */
function Week({ quiz, exam }: { quiz: Record<string, number>; exam: string }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { d, k: `${exam}|${dayKey(d)}` };
  });
  return (
    <ol className="st-week" aria-label="Last 7 days">
      {days.map(({ d, k }) => {
        const done = k in quiz;
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        return (
          <li key={k} className={done ? "on" : ""}>
            <span aria-hidden="true">{label[0]}</span>
            <span className="sr">{`${label}: ${done ? `${quiz[k]} of ${DAILY_SIZE}` : "no quiz"}`}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function DailyView({ exam, questions }: { exam: Exam; questions: Question[] }) {
  const { progress, ready, update, touchDay } = useProgress();
  const [set, setSet] = useState<Question[] | null>(null);
  const key = quizKey(exam.id);
  const doneScore = progress.quiz[key];
  const st = quizStreak(progress.quiz, exam.id);
  const due = dueQuestions(progress.review).length;

  const start = () => setSet(dailyPick(questions, exam.id, dayKey(), progress.practice));
  const onAnswer = ({ id, ok }: QuizResult) => {
    update((p) => ({ ...p, practice: { ...p.practice, [id]: ok }, review: recordAnswers(p.review, [{ id, ok }]) }));
    touchDay();
  };
  const onFinish = (rs: QuizResult[]) => {
    const ok = rs.filter((r) => r.ok).length;
    update((p) => ({ ...p, quiz: { ...p.quiz, [key]: Math.max(p.quiz[key] ?? 0, ok) } }));
    syncReminders(readPref(), true, quizStreak({ ...progress.quiz, [key]: ok }, exam.id)).catch(() => {});
  };

  if (set)
    return (
      <>
        <section className="hero">
          <p className="eyebrow">{exam.name} · Daily quiz</p>
          <h1>Today&apos;s 10</h1>
        </section>
        <QuizRun
          questions={set}
          onAnswer={onAnswer}
          onFinish={onFinish}
          summary={(rs) => {
            const ok = rs.filter((r) => r.ok).length;
            const wrong = rs.length - ok;
            return (
              <div className="card st-done">
                <p className="eyebrow">Done for today</p>
                <p className="score-big"><CountUp to={ok} /> <span className="muted">/ {rs.length}</span></p>
                <p className="muted">
                  {wrong ? `The ${wrong} you missed will come back for revision tomorrow, then after 3 and 7 days.` : "A clean sweep. See you tomorrow."}
                </p>
                <div className="row actions">
                  <Link className="btn primary" href="/">Back to today</Link>
                  <Link className="btn" href="/practice">Practise more</Link>
                </div>
              </div>
            );
          }}
        />
      </>
    );

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Daily quiz</h1>
        <p className="muted">Ten questions a day, mixed across subjects. Keep the streak alive and missed questions return for spaced revision.</p>
      </section>
      <div className="grid2" key={ready ? "r" : "l"}>
        <div className="card">
          <p className="eyebrow">Quiz streak</p>
          <p className="score-big"><CountUp to={st} /> <span className="muted st-unit">day{st === 1 ? "" : "s"}</span></p>
          <Week quiz={progress.quiz} exam={exam.id} />
        </div>
        <div className="card">
          <p className="eyebrow">Today</p>
          {!ready ? (
            <p className="muted">Loading…</p>
          ) : doneScore !== undefined ? (
            <>
              <h2 className="h3">Done: {doneScore} of {DAILY_SIZE}</h2>
              <p className="muted">A new quiz unlocks tomorrow.</p>
              {due > 0 && <Link className="btn primary" href="/revise">Revise {due} missed question{due > 1 ? "s" : ""}</Link>}
            </>
          ) : (
            <>
              <h2 className="h3">{DAILY_SIZE} questions · about 5 minutes</h2>
              <p className="muted">Untimed. You see the solution after each answer.</p>
              <button type="button" className="btn primary" onClick={start} disabled={!questions.length}>Start today&apos;s quiz</button>
            </>
          )}
        </div>
      </div>
      <ReminderSettings doneToday={doneScore !== undefined} streak={st} />
    </>
  );
}
