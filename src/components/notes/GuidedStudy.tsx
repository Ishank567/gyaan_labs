"use client";
import { useEffect, useRef, useState } from "react";
import { animate } from "motion";
import { useProgress } from "@/lib/progress/provider";
import { prefersReducedMotion } from "@/lib/motion";
import { REVIEW_DAYS, dayKey, scheduleReview, topicKey, type Rating } from "@/lib/stats";
import type { McQ } from "@/lib/notes/types";

const STEPS = ["Warm up", "Read", "Recall", "Rate"];
const RATINGS: { r: Rating; label: string }[] = [
  { r: 0, label: "Again" },
  { r: 1, label: "Hard" },
  { r: 2, label: "Good" },
  { r: 3, label: "Easy" },
];

/** "in 3 days", "tomorrow", "today" for a YYYY-MM-DD local date. */
function when(due: string) {
  const [y, m, d] = due.split("-").map(Number);
  const days = Math.round((new Date(y, m - 1, d).getTime() - new Date(new Date().toDateString()).getTime()) / 864e5);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/**
 * Guided study for one topic, built on how memory works:
 * 1. Warm up: answer before reading (a wrong guess makes the right answer stick better).
 * 2. Read the card.
 * 3. Recall the recap lines from memory before seeing them (retrieval practice).
 * 4. Rate how well you know it; the topic comes back for review after a growing gap (spaced repetition).
 */
export function GuidedStudy({ reviewKey, subject, syllabusTopic, topicId, title, recap, quiz, readHref }: {
  reviewKey: string; subject: string; syllabusTopic: string; topicId: string; title: string; recap: string[]; quiz: McQ[];
  /** Where the Read step sends you: the topic's in-depth notes page when it has one, else the card body. */
  readHref?: string;
}) {
  const { progress, update, touchDay, toast } = useProgress();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  const [shown, setShown] = useState<boolean[]>(() => recap.map(() => false));
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const rev = progress.review?.[reviewKey];
  const due = rev && rev.due <= dayKey();
  const id = `gd-${topicId}`;

  useEffect(() => {
    if (!open || !moved.current) return;
    heading.current?.focus();
    if (!prefersReducedMotion() && panel.current) animate(panel.current, { opacity: [0, 1], x: [14, 0] }, { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] });
  }, [step, open]);

  const go = (n: number) => { moved.current = true; setStep(n); };
  const start = () => { moved.current = true; setOpen(true); setStep(0); setPicks(quiz.map(() => null)); setShown(recap.map(() => false)); };

  const rate = (r: Rating) => {
    const next = scheduleReview(rev, r);
    const k = topicKey("upsc", subject, syllabusTopic);
    update((p) => ({ ...p, done: { ...p.done, [k]: true }, review: { ...p.review, [reviewKey]: next } }));
    touchDay();
    toast(`Saved. Next review ${when(next.due)}.`);
    setOpen(false);
  };

  const preview = (r: Rating) => REVIEW_DAYS[scheduleReview(rev, r).b];

  return (
    <div className={`n-guide${open ? " n-gopen" : ""}`}>
      {!open && (
        <div className="n-gbar">
          <span className="n-gico" aria-hidden="true">🧭</span>
          <p className="n-gtxt">
            <b>Guided study</b>
            <span>{rev ? (due ? "Due for review today." : `Next review ${when(rev.due)}.`) : "Warm up, read, recall, rate. About 5 minutes."}</span>
          </p>
          <button type="button" className="n-gstart" onClick={start} aria-describedby={`${id}-t`}>
            {rev ? (due ? "Review now" : "Study again") : "Start"}<span className="n-sr" id={`${id}-t`}> guided study: {title}</span>
          </button>
        </div>
      )}
      {open && (
        <section className="n-gpanel" aria-labelledby={`${id}-h`}>
          <ol className="n-gsteps">
            {STEPS.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined} className={i < step ? "n-gdone" : undefined}>
                <i aria-hidden="true">{i < step ? "✓" : i + 1}</i>{s}
              </li>
            ))}
          </ol>
          <div ref={panel} className="n-gbody">
            {step === 0 && (
              <>
                <h3 id={`${id}-h`} ref={heading} tabIndex={-1}>Warm up: guess before you read</h3>
                <p className="n-gnote">Getting it wrong now is fine. A guess makes the right answer easier to remember.</p>
                {quiz.map((q, i) => (
                  <div className="n-gq" key={q.q}>
                    <p className="n-qt"><b>{i + 1}.</b> {q.q}</p>
                    <div className="n-qos">
                      {q.options.map((o, j) => {
                        const pick = picks[i];
                        const cls = pick === null ? "" : j === q.answer ? " n-right" : j === pick ? " n-wrong" : "";
                        return (
                          <button type="button" key={o} className={`n-qo${cls}`} disabled={pick !== null}
                            onClick={() => setPicks((p) => p.map((x, n) => (n === i ? j : x)))}>{o}</button>
                        );
                      })}
                    </div>
                    {picks[i] !== null && <p className="n-qe" role="status">{picks[i] === q.answer ? "Right. " : "Not quite. "}{q.why}</p>}
                  </div>
                ))}
                <div className="n-gnav"><button type="button" className="n-gnext" onClick={() => go(1)}>{picks.every((p) => p !== null) ? "Next: read" : "Skip to reading"}</button></div>
              </>
            )}
            {step === 1 && (
              <>
                <h3 id={`${id}-h`} ref={heading} tabIndex={-1}>Read the card</h3>
                <p className="n-gnote">Read the points, the visual and the exam traps below. Ask yourself why each fact is true, not just what it is.</p>
                <div className="n-gnav">
                  <a className="n-glink" href={readHref ?? `#${topicId}-body`}>{readHref ? "Open the in-depth notes" : "Go to the notes"}</a>
                  <button type="button" className="n-gnext" onClick={() => go(2)}>I have read it</button>
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h3 id={`${id}-h`} ref={heading} tabIndex={-1}>Recall from memory</h3>
                <p className="n-gnote">Without looking, say each key point aloud or write it down. Then tap to check.</p>
                <ol className="n-grecall">
                  {recap.map((r, i) => (
                    <li key={r}>
                      {shown[i]
                        ? <span>{r}</span>
                        : <button type="button" onClick={() => setShown((s) => s.map((x, n) => (n === i ? true : x)))}>Point {i + 1}: tap to check<span className="n-sr"> your answer</span></button>}
                    </li>
                  ))}
                </ol>
                <div className="n-gnav"><button type="button" className="n-gnext" onClick={() => go(3)}>Next: rate yourself</button></div>
              </>
            )}
            {step === 3 && (
              <>
                <h3 id={`${id}-h`} ref={heading} tabIndex={-1}>How well do you know it now?</h3>
                <p className="n-gnote">Be honest. Topics you find hard come back sooner; easy ones wait longer.</p>
                <div className="n-grate" role="group" aria-label="Rate your recall">
                  {RATINGS.map(({ r, label }) => {
                    const d = preview(r);
                    return <button type="button" key={label} data-r={r} onClick={() => rate(r)}><b>{label}</b><small>{d === 1 ? "tomorrow" : `in ${d} days`}</small></button>;
                  })}
                </div>
              </>
            )}
          </div>
          <button type="button" className="n-gclose" onClick={() => setOpen(false)}>Close<span className="n-sr"> guided study</span></button>
        </section>
      )}
    </div>
  );
}
