"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { dayKey, dueQuestions, LEARNT, qKey, recordAnswers } from "@/lib/stats";
import type { Exam, Question } from "@/lib/content/types";
import { QuizRun, type QuizResult } from "@/components/study/QuizRun";
import { Cover, EmptyState } from "@/components/Art";
import { Icon } from "@/components/Icons";
import "@/styles/study.css";

const MAX = 20;

export function ReviseView({ exam, questions }: { exam: Exam; questions: Question[] }) {
  const { progress, ready, update, touchDay } = useProgress();
  const [set, setSet] = useState<Question[] | null>(null);
  const [deck, setDeck] = useState<string | null>(null);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const due = dueQuestions(progress.review).map((id) => byId.get(id)).filter((q): q is Question => !!q);
  const today = dayKey();
  const mine = questions.map((q) => progress.review[qKey(q.id)]).filter((r) => !!r);
  const upcoming = mine.filter((r) => r.b !== LEARNT && r.due > today).length;
  const learnt = mine.filter((r) => r.b === LEARNT).length;

  /* One deck per subject: due cards, plus how much of that subject's revision pile is learnt. */
  const decks = new Map<string, { due: Question[]; total: number; learnt: number }>();
  for (const q of questions) {
    const r = progress.review[qKey(q.id)];
    if (!r) continue;
    const d = decks.get(q.subject) ?? { due: [], total: 0, learnt: 0 };
    d.total++;
    if (r.b === LEARNT) d.learnt++;
    decks.set(q.subject, d);
  }
  for (const q of due) decks.get(q.subject)?.due.push(q);
  const deckList = [...decks.entries()].filter(([, d]) => d.due.length).sort((a, b) => b[1].due.length - a[1].due.length);
  const start = (qs: Question[], name: string | null) => { setDeck(name); setSet(qs.slice(0, MAX)); window.scrollTo(0, 0); };

  const onAnswer = ({ id, ok }: QuizResult) => {
    update((p) => ({ ...p, practice: { ...p.practice, [id]: ok }, review: recordAnswers(p.review, [{ id, ok }]) }));
    touchDay();
  };

  if (set)
    return (
      <>
        <section className="hero">
          <p className="eyebrow">{exam.name} · Revision</p>
          <h1>{deck ?? "All decks"}</h1>
        </section>
        <QuizRun
          questions={set}
          flash
          onAnswer={onAnswer}
          summary={(rs) => {
            const ok = rs.filter((r) => r.ok).length;
            return (
              <div className="card st-done">
                <p className="eyebrow">Revision done</p>
                <p className="score-big">{ok} <span className="muted">/ {rs.length}</span></p>
                <p className="muted">Right answers move to a longer gap (3 days, then 7). Wrong ones come back tomorrow.</p>
                <div className="row actions">
                  <button type="button" className="btn primary" onClick={() => { setSet(null); setDeck(null); }}>Back to decks</button>
                  <Link className="btn ghost" href="/">Today</Link>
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
        <>
          <div className="card deck-all">
            <div>
              <h2 className="h3">{due.length} card{due.length > 1 ? "s" : ""} due</h2>
              <p className="muted" style={{ margin: 0 }}>{due.length > MAX ? `Start all begins with the ${MAX} most overdue.` : "Most overdue first."}</p>
            </div>
            <button type="button" className="btn primary" onClick={() => start(due, null)}><Icon name="play" size={18} /> Start all</button>
          </div>
          <h2 className="eyebrow" style={{ margin: "20px 4px 10px" }}>Decks</h2>
          <ul className="decks">
            {deckList.map(([subject, d]) => {
              const pct = d.total ? Math.round((d.learnt / d.total) * 100) : 0;
              return (
                <li key={subject} className={`deck${d.due.length > 2 ? " deep" : d.due.length > 1 ? " one" : ""}`}>
                  <div className="deck-face">
                    <Cover subject={subject} size={44} />
                    <div className="deck-t">
                      <h3>{subject}</h3>
                      <p><span className="dot-num">{d.due.length}</span> due · {pct}% learnt</p>
                    </div>
                    <div className="bar good" role="progressbar" aria-label={`${subject} mastery`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
                    <button type="button" className="btn" onClick={() => start(d.due, subject)} aria-label={`Review ${subject}, ${d.due.length} due`}>Review</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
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
