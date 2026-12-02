"use client";
import type { Question } from "@/lib/content/types";
import { Cover } from "./Art";
import { Icon } from "./Icons";

const L = "ABCD";

export function QuestionCard({
  q, pick, reveal, saved, onPick, onToggleSave, skippedNote = false,
}: {
  q: Question;
  pick: number | null;
  reveal: boolean;
  saved: boolean;
  onPick?: (i: number) => void;
  onToggleSave: () => void;
  skippedNote?: boolean;
}) {
  const shown = reveal && pick !== null;
  return (
    <div className="card">
      <div className="q-meta">
        <Cover subject={q.subject} size={36} />
        <span className="t"><b>{q.subject}</b><span>{q.topic}</span></span>
        <button type="button" className="save-btn" aria-pressed={saved} onClick={onToggleSave}>
          <Icon name="saved" size={18} />
          {saved ? "Saved" : "Save"}
        </button>
      </div>
      <div className="q" id={`q-${q.id}`}>{q.question}</div>
      <div className="opts" role="group" aria-labelledby={`q-${q.id}`}>
        {q.options.map((o, i) => {
          let cls = "";
          if (shown) cls = i === q.answer ? "right" : i === pick ? "wrong" : "";
          return (
            <button type="button" key={i} className={`opt ${cls}`} aria-pressed={!shown && pick === i} disabled={shown} onClick={() => onPick?.(i)}>
              <span className="b" aria-hidden="true">{L[i]}</span>
              <span><span className="sr">Option {L[i]}: </span>{o}</span>
              {shown && i === q.answer && <span className="sr"> (correct answer)</span>}
              {shown && i === pick && i !== q.answer && <span className="sr"> (your answer)</span>}
            </button>
          );
        })}
      </div>
      {shown && (
        <div className={`exp ${pick === q.answer ? "ok" : "no"}`} role="status">
          <b>{pick === q.answer ? "Correct." : `${skippedNote ? "Skipped. " : ""}Answer: ${L[q.answer]}.`}</b> {q.explanation}
        </div>
      )}
    </div>
  );
}
