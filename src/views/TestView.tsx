"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useProgress } from "@/lib/progress/provider";
import { fmtClock, scoreTest, type Attempt } from "@/lib/scoring";
import { wrongInMocks } from "@/lib/stats";
import type { Exam, Mock, Question } from "@/lib/content/types";
import { QuestionCard } from "@/components/QuestionCard";
import { Ring, confetti } from "@/components/Charts";
import { CountUp } from "@/components/CountUp";

const L = "ABCD";
const LIVE = "gyaan-live-test";

interface Props { exam: Exam; mock: Mock | null; drill?: boolean; questions: Question[] }

export function TestView({ exam, mock: given, drill, questions }: Props) {
  const { progress, ready, recordAttempt, touchDay, update, toast, announce } = useProgress();
  const router = useRouter();

  // A drill is built on the device from questions answered wrongly in earlier mocks.
  const mock = useMemo<Mock | null>(() => {
    if (!drill) return given;
    if (!ready) return null;
    const ids = wrongInMocks(exam.id, questions, progress.history);
    if (!ids.length) return null;
    return { id: "drill", exam: exam.id, name: "Revision drill", minutes: Math.max(3, ids.length), positive: 2, negative: exam.id === "ssc" ? 0.5 : 0.66, questionIds: ids };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drill, ready, given, exam.id, questions]);

  const qs = useMemo(() => {
    if (!mock) return [];
    const byId = new Map(questions.map((q) => [q.id, q]));
    return mock.questionIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
  }, [mock, questions]);

  const [started, setStarted] = useState(false);
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(0);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Record<string, number>>({});
  const [mark, setMark] = useState<Record<string, boolean>>({});
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<Attempt | null>(null);
  const [rev, setRev] = useState(0);
  const warned = useRef(0);
  const ansRef = useRef(ans);
  useEffect(() => { ansRef.current = ans; }, [ans]);

  const start = () => {
    if (!mock) return;
    setAns({}); setMark({}); setI(0); setConfirm(false); setResult(null); setRev(0); warned.current = 0;
    const e = Date.now() + mock.minutes * 60000;
    setEnd(e); setNow(Date.now()); setStarted(true);
    touchDay();
    try { sessionStorage.setItem(LIVE, mock.id); } catch { /* ignore */ }
  };

  const submit = useCallback(() => {
    if (!mock) return;
    const r = scoreTest({ exam: exam.id, mock, questions: qs, answers: ansRef.current, timeUsedMs: mock.minutes * 60000 - (end - Date.now()) });
    recordAttempt(r);
    setResult(r);
    setRev(0);
    try { sessionStorage.removeItem(LIVE); } catch { /* ignore */ }
    window.scrollTo(0, 0);
    announce(`Test submitted. Score ${r.score.toFixed(2)} out of ${r.max}.`);
    if (r.pct >= 60) setTimeout(confetti, 500);
  }, [mock, exam.id, qs, end, recordAttempt, announce]);

  // Timer: ticks twice a second, warns at 5 and 1 minutes, auto-submits at zero.
  useEffect(() => {
    if (!started || result || !mock) return;
    const h = setInterval(() => {
      const left = end - Date.now();
      setNow(Date.now());
      if (left <= 0) { submit(); return; }
      for (const m of [5, 1]) {
        if (left < m * 60000 && warned.current !== m && mock.minutes > m) {
          warned.current = m;
          const msg = `${m} minute${m > 1 ? "s" : ""} left`;
          announce(msg); toast(msg);
        }
      }
    }, 500);
    return () => clearInterval(h);
  }, [started, result, end, mock, submit, announce, toast]);

  // Warn before leaving a live test, and clear the live flag on unmount.
  useEffect(() => {
    if (!started || result) return;
    const before = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [started, result]);
  useEffect(() => () => { try { sessionStorage.removeItem(LIVE); } catch { /* ignore */ } }, []);

  // Live test: hide the dock so the hall is distraction free (and the action bar sits at the bottom edge).
  useEffect(() => {
    if (!started || result) return;
    document.body.dataset.immersive = "1";
    return () => { delete document.body.dataset.immersive; };
  }, [started, result]);

  const toggleSave = (id: string) => {
    const on = !progress.saved[id];
    update((p) => ({ ...p, saved: { ...p.saved, [id]: on } }));
    toast(on ? "Saved for revision" : "Removed");
  };

  if (drill && ready && !mock)
    return (
      <div className="card">
        <h1 className="h3">Nothing to drill yet</h1>
        <p className="muted">Questions you miss in a mock land here. <Link href="/mock">Take a mock test</Link>.</p>
      </div>
    );
  if (!mock || !qs.length) return <div className="card muted">Loading test…</div>;

  if (!started)
    return (
      <>
        <section className="hero">
          <p className="eyebrow">{exam.name}</p>
          <h1>{mock.name}</h1>
          <p className="muted">Read the instructions, then start when you are ready.</p>
        </section>
        <div className="card">
          <div className="mock-stats" style={{ marginBottom: "var(--s3)" }}>
            <div><b className="dot-num">{qs.length}</b><span>Questions</span></div>
            <div><b className="dot-num">{mock.minutes}</b><span>Minutes</span></div>
            <div><b className="dot-num">+{mock.positive}</b><span>−{mock.negative} wrong</span></div>
          </div>
          <ul style={{ margin: 0, paddingLeft: "1.2em", display: "grid", gap: 6 }}>
            <li>{qs.length} questions, {mock.minutes} minutes. The test submits itself when time runs out.</li>
            <li>+{mock.positive} for a correct answer, −{mock.negative} for a wrong one. Skipped questions score zero.</li>
            <li>Use the answer sheet to jump between questions and mark ones to review.</li>
          </ul>
          <div className="row actions" style={{ marginTop: "var(--s3)" }}>
            <button type="button" className="btn primary" onClick={start}>Start test</button>
            <Link className="btn ghost" href="/mock">Back</Link>
          </div>
        </div>
      </>
    );

  if (result) {
    const q = qs[rev];
    const a = ans[q.id];
    return (
      <>
        <section className="hero"><p className="eyebrow">Result</p><h1>{result.name}</h1></section>
        <div className="grid2">
          <div className="card result-hero">
            <p className="eyebrow">Score</p>
            <div className="row" style={{ gap: 16, marginTop: 6, flexWrap: "nowrap" }}>
              <Ring pct={result.pct} />
              <div>
                <div className="row" style={{ alignItems: "baseline", gap: 8 }}>
                  <span className="score-big"><CountUp to={result.score} decimals={2} /></span>
                  <span className="muted">/ {result.max}</span>
                </div>
                <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                  {result.pct >= 70 ? "Excellent work. Keep this pace." : result.pct >= 40 ? "Good attempt. Review the misses below." : "Tough one. The solutions below will help."}
                </p>
              </div>
            </div>
            <div className="row res-pills" style={{ marginTop: 12 }}>
              <span className="pill good">{result.correct} correct</span>
              <span className="pill bad">{result.wrong} wrong</span>
              <span className="pill">{result.skipped} skipped</span>
            </div>
            <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>
              Accuracy {result.accuracy}% · Time used {fmtClock(result.timeUsedMs)} · Negative marks lost {(result.wrong * mock.negative).toFixed(2)}
            </p>
          </div>
          <div className="card">
            <p className="eyebrow">By section</p>
            {Object.entries(result.sections).map(([s, v]) => (
              <div className="sec-row" key={s}>
                <span>{s}</span>
                <div className="bar"><i style={{ width: `${Math.round((v.ok / v.n) * 100)}%` }} /></div>
                <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{v.ok}/{v.n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="row">
            <h2 className="eyebrow" style={{ marginRight: "auto" }}>Solutions</h2>
            <span className="muted" style={{ fontSize: 13 }}>Q{rev + 1} of {qs.length}</span>
          </div>
          <div className="omr" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(44px,1fr))" }}>
            {qs.map((x, k) => {
              const ua = ans[x.id];
              const st = ua === undefined ? "" : ua === x.answer ? "good" : "bad";
              return (
                <button type="button" key={x.id} className={k === rev ? "cur" : ""} onClick={() => setRev(k)}
                  style={st ? { background: `var(--${st})`, borderColor: `var(--${st})`, color: "#fff" } : undefined}
                  aria-label={`Solution ${k + 1}: ${st === "good" ? "correct" : st === "bad" ? "wrong" : "skipped"}`} aria-current={k === rev ? "true" : undefined}>
                  {k + 1}
                </button>
              );
            })}
          </div>
        </div>
        <QuestionCard key={q.id} q={q} pick={a === undefined ? -1 : a} reveal saved={!!progress.saved[q.id]} onToggleSave={() => toggleSave(q.id)} skippedNote={a === undefined} />
        <div className="row actions">
          <button type="button" className="btn primary" onClick={() => router.push("/mock")}>Back to mock tests</button>
          <button type="button" className="btn" onClick={start}>Retake</button>
        </div>
      </>
    );
  }

  const q = qs[i];
  const a = ans[q.id];
  const answered = Object.keys(ans).length;
  const left = end - now;
  return (
    <>
      <div className="testbar">
        <div className="row">
          <h1>{mock.name}</h1>
          <span className={`timer${left < 60000 ? " low" : ""}`} role="timer" aria-label="Time left">{fmtClock(left)}</span>
        </div>
        <div className="bar accent" role="progressbar" aria-label="Answered" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={qs.length}>
          <i style={{ width: `${(answered / qs.length) * 100}%`, transition: "width .4s var(--ease)" }} />
        </div>
      </div>
      <div className="hall">
        <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
          <div className="muted" style={{ fontSize: 13 }}>Question {i + 1} of {qs.length} · +{mock.positive} / −{mock.negative}</div>
          <div className="card">
            <div className="q" id="hall-q">{q.question}</div>
            <div className="opts" role="group" aria-labelledby="hall-q">
              {q.options.map((o, k) => (
                <button type="button" key={k} className="opt" aria-pressed={a === k} onClick={() => setAns((s) => ({ ...s, [q.id]: k }))}>
                  <span className="b" aria-hidden="true">{L[k]}</span><span><span className="sr">Option {L[k]}: </span>{o}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="actionbar">
            <button type="button" className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
            <button type="button" className="btn" onClick={() => setAns((s) => { const n = { ...s }; delete n[q.id]; return n; })}>Clear</button>
            <button type="button" className="btn" aria-pressed={!!mark[q.id]} onClick={() => setMark((m) => ({ ...m, [q.id]: !m[q.id] }))}>{mark[q.id] ? "Unmark" : "Mark for review"}</button>
            <button type="button" className="btn primary" onClick={() => (i === qs.length - 1 ? setConfirm(true) : setI(i + 1))}>
              {i === qs.length - 1 ? "Review" : "Save & next"}
            </button>
          </div>
        </div>
        <aside className="card" aria-label="Answer sheet">
          <p className="eyebrow">Answer sheet</p>
          <div className="omr">
            {qs.map((x, k) => (
              <button type="button" key={x.id} onClick={() => setI(k)}
                className={`${ans[x.id] !== undefined ? "ans" : ""} ${mark[x.id] ? "mark" : ""} ${k === i ? "cur" : ""}`}
                aria-label={`Question ${k + 1}${ans[x.id] !== undefined ? ", answered" : ""}${mark[x.id] ? ", marked for review" : ""}`} aria-current={k === i ? "true" : undefined}>
                {k + 1}
              </button>
            ))}
          </div>
          <div className="legend"><span><i style={{ background: "var(--good)" }} />Answered</span><span><i style={{ boxShadow: "inset 0 0 0 2px var(--warn)" }} />Marked</span></div>
          <p className="muted" style={{ fontSize: 13, margin: "12px 0" }}>{answered} of {qs.length} answered</p>
          {confirm ? (
            <>
              <p style={{ fontSize: 13, margin: "0 0 8px" }}>Submit now? {qs.length - answered} unanswered.</p>
              <div className="row">
                <button type="button" className="btn primary" onClick={submit}>Yes, submit</button>
                <button type="button" className="btn" onClick={() => setConfirm(false)}>Keep going</button>
              </div>
            </>
          ) : (
            <button type="button" className="btn primary" style={{ width: "100%" }} onClick={() => setConfirm(true)}>Submit test</button>
          )}
        </aside>
      </div>
    </>
  );
}
