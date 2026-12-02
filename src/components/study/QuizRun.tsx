"use client";
import { useRef, useState, type ReactNode } from "react";
import type { Question } from "@/lib/content/types";
import { useProgress } from "@/lib/progress/provider";
import { QuestionCard } from "@/components/QuestionCard";
import "@/styles/study.css";
import { haptic } from "@/lib/haptics";

export interface QuizResult { id: string; ok: boolean }

/**
 * Runs a short untimed set one question at a time: pick an answer, read the solution, go on.
 * Each answer is reported as it happens (so leaving halfway still counts), and the end screen
 * lists what was right and wrong.
 */
export function QuizRun({ questions, onAnswer, onFinish, summary, flash }: {
  questions: Question[];
  /** Flashcard look: each question deals in like a card from a stack. */
  flash?: boolean;
  onAnswer: (r: QuizResult) => void;
  onFinish?: (results: QuizResult[]) => void;
  summary?: (results: QuizResult[]) => ReactNode;
}) {
  const { progress, update, toast, announce } = useProgress();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [done, setDone] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const q = questions[i];

  const answer = (choice: number) => {
    if (!q || pick !== null) return;
    setPick(choice);
    const r = { id: q.id, ok: choice === q.answer };
    haptic(r.ok ? "success" : "error");
    setResults((rs) => [...rs, r]);
    onAnswer(r);
  };
  const next = () => {
    if (i < questions.length - 1) {
      setI(i + 1);
      setPick(null);
      requestAnimationFrame(() => headRef.current?.focus());
      return;
    }
    setDone(true);
    const ok = results.filter((r) => r.ok).length;
    announce(`Finished. ${ok} of ${questions.length} correct.`);
    onFinish?.(results);
    window.scrollTo(0, 0);
  };
  const toggleSave = (id: string) => {
    const on = !progress.saved[id];
    update((p) => ({ ...p, saved: { ...p.saved, [id]: on } }));
    toast(on ? "Saved for revision" : "Removed");
  };

  if (done) {
    const byId = new Map(questions.map((x) => [x.id, x]));
    return (
      <>
        {summary?.(results)}
        <div className="card">
          <h2 className="eyebrow">Your answers</h2>
          <ol className="st-results">
            {results.map((r) => (
              <li key={r.id} className={r.ok ? "ok" : "no"}>
                <span className="st-mark" aria-hidden="true">{r.ok ? "✓" : "✗"}</span>
                <span className="sr">{r.ok ? "Correct: " : "Wrong: "}</span>
                <span>{byId.get(r.id)?.question.split("\n")[0]}</span>
              </li>
            ))}
          </ol>
        </div>
      </>
    );
  }
  if (!q) return null;
  return (
    <>
      <div className="st-progress">
        <h2 ref={headRef} tabIndex={-1} className="st-count">Question {i + 1} of {questions.length}</h2>
        <ol className="st-dots" aria-hidden="true">
          {questions.map((x, k) => {
            const r = results[k];
            return <li key={x.id} className={r ? (r.ok ? "ok" : "no") : k === i ? "cur" : ""} />;
          })}
        </ol>
      </div>
      {flash ? (
        <div className={`flash-stack${questions.length - i > 2 ? " deep" : questions.length - i > 1 ? " one" : ""}`}>
          <div className="flash-card" key={q.id}>
            <QuestionCard q={q} pick={pick} reveal saved={!!progress.saved[q.id]} onPick={answer} onToggleSave={() => toggleSave(q.id)} />
          </div>
        </div>
      ) : (
        <QuestionCard key={q.id} q={q} pick={pick} reveal saved={!!progress.saved[q.id]} onPick={answer} onToggleSave={() => toggleSave(q.id)} />
      )}
      {pick !== null && (
        <div className="row actions">
          <button type="button" className="btn primary" onClick={next}>{i < questions.length - 1 ? "Next question" : "See result"}</button>
        </div>
      )}
    </>
  );
}
