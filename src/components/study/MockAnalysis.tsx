"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import { analyze, fmtSec, tagCounts, tagKey, type Status } from "@/lib/analysis";
import type { Attempt } from "@/lib/scoring";
import type { Question } from "@/lib/content/types";
import type { MistakeTag } from "@/lib/stats";
import "@/styles/study.css";

const L = "ABCD";
const WORD: Record<Status, string> = { right: "correct", wrong: "wrong", skipped: "skipped" };

/**
 * Mock analysis: time per question, accuracy by subject, silly-versus-concept tags on each mistake,
 * and a retry of the wrong answers only. Used on the result screen and on the analysis page.
 */
export function MockAnalysis({ attempt, questions, onRetry }: { attempt: Attempt; questions: Question[]; onRetry?: (ids: string[]) => void }) {
  const { progress, update } = useProgress();
  const a = analyze(attempt, questions);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const counts = tagCounts(attempt.id, a.wrongIds, progress.tags);
  const maxMs = Math.max(1, ...a.rows.map((r) => r.ms ?? 0));
  const setTag = (qid: string, t: MistakeTag) =>
    update((p) => {
      const k = tagKey(attempt.id, qid);
      const tags = { ...p.tags };
      if (tags[k] === t) delete tags[k];
      else tags[k] = t;
      return { ...p, tags };
    });

  return (
    <section className="st-analysis" aria-labelledby={`an-${attempt.id}`}>
      <h2 className="h3" id={`an-${attempt.id}`}>Analysis</h2>

      <div className="grid2">
        <div className="card">
          <p className="eyebrow">Time per question</p>
          {a.timed ? (
            <>
              <p className="muted st-note">
                Average {fmtSec(a.avgMs)} · on correct answers {fmtSec(a.avgRightMs)} · on wrong answers {fmtSec(a.avgWrongMs)}
              </p>
              <ol className="st-bars" aria-label="Seconds spent on each question">
                {a.rows.map((r) => (
                  <li key={r.id} className={r.status} style={{ ["--h" as string]: `${Math.max(4, Math.round(((r.ms ?? 0) / maxMs) * 100))}%` }}>
                    <span className="sr">{`Q${r.n}: ${fmtSec(r.ms)}, ${WORD[r.status]}`}</span>
                  </li>
                ))}
              </ol>
              <div className="legend">
                <span><i style={{ background: "var(--good)" }} />Correct</span>
                <span><i style={{ background: "var(--bad)" }} />Wrong</span>
                <span><i style={{ background: "var(--line)" }} />Skipped</span>
              </div>
              {a.slowest.length > 0 && (
                <p className="st-note">Slowest: {a.slowest.map((r) => `Q${r.n} (${fmtSec(r.ms)}, ${WORD[r.status]})`).join(", ")}</p>
              )}
            </>
          ) : (
            <p className="muted st-note">Time per question is recorded for tests taken from version 1.4 on.</p>
          )}
        </div>
        <div className="card">
          <p className="eyebrow">Accuracy by subject</p>
          <div className="tablewrap">
            <table className="pattern st-table">
              <thead>
                <tr><th scope="col">Subject</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Accuracy</th>{a.timed && <th scope="col">Avg time</th>}</tr>
              </thead>
              <tbody>
                {a.bySubject.map((s) => (
                  <tr key={s.subject}>
                    <th scope="row">{s.subject}</th>
                    <td>{s.right}/{s.n}</td>
                    <td>{s.wrong}</td>
                    <td>{s.accuracy === null ? "–" : `${s.accuracy}%`}</td>
                    {a.timed && <td>{fmtSec(s.avgMs)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row">
          <p className="eyebrow" style={{ marginRight: "auto" }}>Mistakes ({a.wrongIds.length})</p>
          {a.wrongIds.length > 0 && (
            <span className="muted st-note" aria-live="polite">
              {counts.silly} silly · {counts.concept} concept{counts.untagged ? ` · ${counts.untagged} to tag` : ""}
            </span>
          )}
        </div>
        {a.wrongIds.length ? (
          <>
            <p className="muted st-note">Tag each one. Silly mistakes need slower reading; concept gaps need the notes.</p>
            <ol className="st-mistakes">
              {a.rows.filter((r) => r.status === "wrong").map((r) => {
                const q = byId.get(r.id)!;
                const pick = attempt.responses.find((x) => x.id === r.id)?.choice ?? null;
                const t = progress.tags[tagKey(attempt.id, r.id)];
                return (
                  <li key={r.id}>
                    <p className="st-mq"><b>Q{r.n}.</b> {q.question.split("\n")[0]}</p>
                    <p className="muted st-note">
                      You chose {pick === null ? "–" : `${L[pick]}. ${q.options[pick]}`} · Answer {L[q.answer]}. {q.options[q.answer]}
                    </p>
                    <div className="row st-tags" role="group" aria-label={`Tag question ${r.n}`}>
                      <button type="button" className="btn" aria-pressed={t === "s"} onClick={() => setTag(r.id, "s")}>Silly mistake</button>
                      <button type="button" className="btn" aria-pressed={t === "c"} onClick={() => setTag(r.id, "c")}>Concept gap</button>
                      <Link className="linkbtn" href={`/practice?topic=${encodeURIComponent(q.topic)}`}>Practise {q.topic}</Link>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="row actions">
              {onRetry ? (
                <button type="button" className="btn primary" onClick={() => onRetry(a.wrongIds)}>Retry wrong only ({a.wrongIds.length})</button>
              ) : (
                <Link className="btn primary" href={`/mock/drill?from=${encodeURIComponent(attempt.id)}`}>Retry wrong only ({a.wrongIds.length})</Link>
              )}
            </div>
          </>
        ) : (
          <p className="muted st-note">No wrong answers in this attempt.</p>
        )}
      </div>
    </section>
  );
}
