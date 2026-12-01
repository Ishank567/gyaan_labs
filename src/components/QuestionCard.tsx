"use client";
import type { Question } from "@/lib/content/types";
import { Cover } from "./Art";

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
      <div className="row" style={{ marginBottom: 10 }}>
        <Cover subject={q.subject} size={32} />
        <span className="pill">{q.subject}</span>
        <span className="muted" style={{ fontSize: 13 }}>{q.topic}</span>
        <button type="button" className="linkbtn" style={{ marginLeft: "auto" }} aria-pressed={saved} onClick={onToggleSave}>
          {saved ? "★ Saved" : "☆ Save"}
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
        <div className="exp" role="status">
          <b>{pick === q.answer ? "Correct." : `${skippedNote ? "Skipped. " : ""}Answer: ${L[q.answer]}.`}</b> {q.explanation}
        </div>
      )}
    </div>
  );
}
