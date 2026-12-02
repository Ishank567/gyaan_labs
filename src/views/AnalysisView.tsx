"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import type { Exam, Question } from "@/lib/content/types";
import { MockAnalysis } from "@/components/study/MockAnalysis";
import { EmptyState } from "@/components/Art";
import "@/styles/study.css";

const when = (at: number) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function AnalysisView({ exam, questions, initial }: { exam: Exam; questions: Question[]; initial: string | null }) {
  const { progress, ready } = useProgress();
  const hist = progress.history.filter((h) => h.exam === exam.id).slice().reverse();
  const [pick, setPick] = useState<string | null>(initial);
  const attempt = hist.find((h) => h.id === pick) ?? hist[0];

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Mock analysis</h1>
        <p className="muted">Where your time went, which subjects cost marks, and which mistakes were silly slips or real gaps.</p>
      </section>
      {!ready ? (
        <div className="card muted">Loading…</div>
      ) : !attempt ? (
        <div className="card">
          <EmptyState art="emptyMock" title="No mock attempts yet" text="Take a mock test and its analysis will appear here." />
          <div className="row actions" style={{ justifyContent: "center" }}><Link className="btn primary" href="/mock">Mock tests</Link></div>
        </div>
      ) : (
        <>
          <div className="card row">
            <label htmlFor="an-pick" className="muted st-note">Attempt</label>
            <select id="an-pick" className="btn" value={attempt.id} onChange={(e) => setPick(e.target.value)}>
              {hist.map((h) => <option key={h.id} value={h.id}>{h.name} · {when(h.at)} · {h.score.toFixed(2)}/{h.max}</option>)}
            </select>
            <span className="row res-pills" style={{ marginLeft: "auto" }}>
              <span className="pill good">{attempt.correct} correct</span>
              <span className="pill bad">{attempt.wrong} wrong</span>
              <span className="pill">{attempt.skipped} skipped</span>
            </span>
          </div>
          <MockAnalysis key={attempt.id} attempt={attempt} questions={questions} />
        </>
      )}
    </>
  );
}
