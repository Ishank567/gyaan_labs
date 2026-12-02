"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { dayKey, dueQuestions, LEARNT, qKey, recordAnswers } from "@/lib/stats";
import type { Exam, Question } from "@/lib/content/types";
import { QuizRun, type QuizResult } from "@/components/study/QuizRun";
import { EmptyState } from "@/components/Art";
import "@/styles/study.css";

const MAX = 20;

export function ReviseView({ exam, questions }: { exam: Exam; questions: Question[] }) {
  const { progress, ready, update, touchDay } = useProgress();
  const [set, setSet] = useState<Question[] | null>(null);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const due = dueQuestions(progress.review).map((id) => byId.get(id)).filter((q): q is Question => !!q);
  const today = dayKey();
  const mine = questions.map((q) => progress.review[qKey(q.id)]).filter((r) => !!r);
  const upcoming = mine.filter((r) => r.b !== LEARNT && r.due > today).length;
  const learnt = mine.filter((r) => r.b === LEARNT).length;

  const onAnswer = ({ id, ok }: QuizResult) => {
    update((p) => ({ ...p, practice: { ...p.practice, [id]: ok }, review: recordAnswers(p.review, [{ id, ok }]) }));
    touchDay();
  };

  if (set)
    return (
      <>
        <section className="hero">
          <p className="eyebrow">{exam.name} · Revision</p>
          <h1>Missed questions</h1>
        </section>
        <QuizRun
          questions={set}
          onAnswer={onAnswer}
          summary={(rs) => {
            const ok = rs.filter((r) => r.ok).length;
            return (
              <div className="card st-done">
                <p className="eyebrow">Revision done</p>
                <p className="score-big">{ok} <span className="muted">/ {rs.length}</span></p>
                <p className="muted">Right answers move to a longer gap (3 days, then 7). Wrong ones come back tomorrow.</p>
                <div className="row actions">
                  <Link className="btn primary" href="/">Back to today</Link>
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
        <h1>Revise mistakes</h1>
        <p className="muted">Every question you get wrong, in practice, the daily quiz or a mock, comes back after 1, 3 and 7 days until you get it right three times.</p>
      </section>
      <div className="grid3" key={ready ? "r" : "l"}>
        <div className="card stat"><b>{ready ? due.length : "–"}</b><small>Due today</small></div>
        <div className="card stat"><b>{ready ? upcoming : "–"}</b><small>Coming up</small></div>
        <div className="card stat"><b>{ready ? learnt : "–"}</b><small>Learnt</small></div>
      </div>
      {ready && (due.length ? (
        <div className="card">
          <h2 className="h3">{due.length} question{due.length > 1 ? "s" : ""} to revise</h2>
          <p className="muted">{due.length > MAX ? `We'll start with the ${MAX} most overdue.` : "Most overdue first."}</p>
          <button type="button" className="btn primary" onClick={() => setSet(due.slice(0, MAX))}>Start revision</button>
        </div>
      ) : (
        <div className="card">
          <EmptyState art="emptyWeak" title="Nothing due today" text={upcoming ? "Your next revision questions are scheduled for the coming days." : "Questions you get wrong will show up here the next day."} />
          <div className="row actions" style={{ justifyContent: "center" }}>
            <Link className="btn primary" href="/daily">Take the daily quiz</Link>
          </div>
        </div>
      ))}
    </>
  );
}
